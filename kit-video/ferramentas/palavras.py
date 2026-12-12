import argparse
import json
import os
import subprocess
import sys
import wave

"""
Gera a tabela de leitura: palavra@segundo, com o offset de cada bloco somado
e grava o JSON que a montagem usa em `fala`.

Uso:
    py -3 ferramentas\\palavras.py [pasta-de-transcricoes] [pasta-de-audio] [saida-json] [--gap 0.55]

Padrão:
    work/transcricoes/*.transcript.json  +  assets/audio/*.{wav,mp3,m4a,ogg,flac}
    O nome do áudio é associado ao json por prefixo (01-gancho.wav ↔ 01-gancho.transcript.json).
    Saída: montagem/fala.json

Antes de somar os offsets, cada transcrição passa pela mesma limpeza do
limpar-transcricao.py: o Whisper às vezes repete o fim do áudio com os tempos
voltando para trás, e sem isso a âncora por palavra aponta para o lugar errado.

O JSON gerado já tem os offsets somados, então a montagem usa:
    fala: [{ json: "montagem/fala.json", em: 0 }]
"""


def _carregar_limpeza():
    """Lê a limpeza direto do arquivo: importar criaria __pycache__ no kit."""
    caminho = os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "limpar-transcricao.py"
    )
    espaco = {"__file__": caminho, "__name__": "limpar_transcricao"}
    with open(caminho, encoding="utf-8") as f:
        exec(compile(f.read(), caminho, "exec"), espaco)
    return espaco["limpar"]


limpar = _carregar_limpeza()


def sanear(palavras, prefixo, dur):
    """Corta repetição de cauda e palavra depois do fim do áudio."""
    fora_de_ordem = any(
        palavras[i]["start"] < palavras[i - 1]["start"] - 1e-6
        for i in range(1, len(palavras))
    )
    if fora_de_ordem:
        antes = len(palavras)
        removidas = limpar(palavras)
        print(
            f"  [aviso] {prefixo}: timestamps fora de ordem — "
            f"{removidas} de {antes} palavra(s) descartada(s) como repetição do Whisper"
        )
    if dur:
        antes = len(palavras)
        palavras = [p for p in palavras if p["start"] <= dur + 0.5]
        if len(palavras) != antes:
            print(
                f"  [aviso] {prefixo}: {antes - len(palavras)} palavra(s) depois do fim "
                f"do áudio ({dur:.2f}s) descartada(s)"
            )
    return palavras


BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTENSOES_AUDIO = (".wav", ".mp3", ".m4a", ".ogg", ".flac")


def duracao_ffprobe(caminho):
    try:
        res = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                caminho,
            ],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        if res.returncode == 0:
            val = float(res.stdout.strip())
            if val > 0:
                return val
    except Exception:
        pass
    return None


def duracao(caminho):
    dur = duracao_ffprobe(caminho)
    if dur is not None:
        return dur
    if caminho.lower().endswith(".wav"):
        with wave.open(caminho) as w:
            return w.getnframes() / w.getframerate()
    raise RuntimeError(f"não foi possível medir duração de '{caminho}' (ffprobe indisponível ou arquivo inválido)")


def localizar_audio(pasta_audio, prefixo):
    if not os.path.isdir(pasta_audio):
        return None
    for ext in EXTENSOES_AUDIO:
        cand = os.path.join(pasta_audio, prefixo + ext)
        if os.path.exists(cand):
            return cand
    return None


def parse_args(argv=None):
    parser = argparse.ArgumentParser(
        description="Gera fala.json com offsets acumulados a partir das transcrições e áudios."
    )
    parser.add_argument(
        "trans",
        nargs="?",
        default=os.path.join(BASE, "work", "transcricoes"),
        help="Pasta com arquivos *.transcript.json",
    )
    parser.add_argument(
        "audio",
        nargs="?",
        default=os.path.join(BASE, "assets", "audio"),
        help="Pasta com áudios correspondentes (.wav, .mp3, .m4a...)",
    )
    parser.add_argument(
        "saida",
        nargs="?",
        default=os.path.join(BASE, "montagem", "fala.json"),
        help="Caminho do JSON de saída",
    )
    parser.add_argument(
        "--gap",
        type=float,
        default=0.55,
        help="Pausa entre blocos de fala em segundos (padrão: 0.55)",
    )
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    trans_dir = args.trans
    audio_dir = args.audio
    saida_path = args.saida
    gap = args.gap

    if not os.path.isdir(trans_dir):
        print(f"ERRO: pasta de transcrições não encontrada: {trans_dir}", file=sys.stderr)
        sys.exit(1)

    jsons = sorted(f for f in os.listdir(trans_dir) if f.endswith(".transcript.json"))
    if not jsons:
        print(f"ERRO: nenhuma transcrição (*.transcript.json) encontrada em {trans_dir}", file=sys.stderr)
        sys.exit(1)

    offset = 0.0
    saida = []
    avisos_audio = 0

    for nome in jsons:
        prefixo = nome[: -len(".transcript.json")]
        caminho_json = os.path.join(trans_dir, nome)
        try:
            with open(caminho_json, encoding="utf-8-sig") as f:
                palavras = json.load(f)
        except Exception as exc:
            print(f"ERRO: falha ao ler '{caminho_json}': {exc}", file=sys.stderr)
            sys.exit(1)

        if not isinstance(palavras, list):
            print(f"ERRO: '{caminho_json}' não contém uma lista de palavras", file=sys.stderr)
            sys.exit(1)

        audio_path = localizar_audio(audio_dir, prefixo)
        if audio_path:
            try:
                dur = duracao(audio_path)
            except Exception as exc:
                print(f"AVISO: falha ao medir '{audio_path}' ({exc}); usando max(end) da transcrição.", file=sys.stderr)
                avisos_audio += 1
                dur = max((p.get("end", 0) for p in palavras), default=0)
        else:
            print(
                f"AVISO: áudio correspondente a '{prefixo}' não encontrado em '{audio_dir}' "
                f"(extensões: {', '.join(EXTENSOES_AUDIO)}); usando max(end) da transcrição.",
                file=sys.stderr,
            )
            avisos_audio += 1
            dur = max((p.get("end", 0) for p in palavras), default=0)
        palavras = sanear(palavras, prefixo, dur if audio_path else 0)

        print(f"--- {prefixo} (off {offset:.2f}s, dur {dur:.2f}s, gap {gap:.2f}s) ---")
        linha = []
        for p in palavras:
            texto = p.get("text", p.get("word", ""))
            st = float(p.get("start", 0))
            en = float(p.get("end", st))
            linha.append(f"{texto}@{offset + st:.2f}")
            saida.append(
                {
                    "text": texto,
                    "start": round(offset + st, 3),
                    "end": round(offset + en, 3),
                }
            )
            if len(linha) == 9:
                print("  " + " ".join(linha))
                linha = []
        if linha:
            print("  " + " ".join(linha))

        offset += dur + gap

    total_est = max(0.0, offset - gap)
    print(f"\ntotal estimado da narração: {total_est:.2f}s (gap={gap:.2f}s, avisos_audio={avisos_audio})")

    saida_dir = os.path.dirname(os.path.abspath(saida_path))
    if saida_dir:
        os.makedirs(saida_dir, exist_ok=True)
    with open(saida_path, "w", encoding="utf-8") as f:
        json.dump(saida, f, ensure_ascii=False, indent=2)
    print(f"fala.json: {saida_path} ({len(saida)} palavras)")


if __name__ == "__main__":
    main()
