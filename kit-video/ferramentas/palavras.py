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

Formatos de transcrição aceitos:
    - whisper.cpp: {"transcription": [{"tokens": [{"text": " Olá", "offsets": {"from": 0, "to": 300}}]}]}
      (offsets em milissegundos; os tokens são agrupados em palavras);
    - OpenAI / whisper com palavras: {"words": [{"word": "...", "start": 0.0, "end": 0.3}]}
      ou {"segments": [{"words": [...]}]};
    - lista plana: [{"text": "...", "start": 0.0, "end": 0.3}].

Sai com código 1 (e mensagem clara) quando a pasta não existe, está vazia,
o JSON é inválido ou não tem nenhuma palavra.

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


def _eh_marcador(texto):
    t = texto.strip()
    return not t or t.startswith("[") or t.startswith("(_")


def _numero(valor):
    try:
        return float(valor)
    except (TypeError, ValueError):
        return None


def _normalizar_palavras(itens):
    saida = []
    for p in itens:
        if not isinstance(p, dict):
            continue
        texto = str(
            p.get("word") or p.get("text") or p.get("palavra") or p.get("texto") or ""
        ).strip()
        if _eh_marcador(texto):
            continue
        inicio = _numero(p.get("start", p.get("inicio")))
        if inicio is None:
            continue
        fim = _numero(p.get("end", p.get("fim")))
        if fim is None or fim < inicio:
            fim = inicio
        saida.append({"text": texto, "start": inicio, "end": fim})
    return saida


def _de_whisper_cpp(dados):
    palavras = []
    atual = None
    for segmento in dados.get("transcription") or []:
        if not isinstance(segmento, dict):
            continue
        for token in segmento.get("tokens") or []:
            if not isinstance(token, dict):
                continue
            bruto = str(token.get("text") or "")
            if _eh_marcador(bruto):
                continue
            offsets = token.get("offsets") or {}
            inicio_ms = _numero(offsets.get("from"))
            if inicio_ms is None:
                continue
            fim_ms = _numero(offsets.get("to"))
            if fim_ms is None:
                fim_ms = inicio_ms
            inicio = inicio_ms / 1000.0
            fim = fim_ms / 1000.0
            texto = bruto.strip()
            if not texto:
                continue
            novo = atual is None or bruto[:1].isspace()
            if novo:
                if atual is not None:
                    palavras.append(atual)
                atual = {"text": texto, "start": inicio, "end": fim}
            else:
                atual["text"] += texto
                atual["end"] = fim
    if atual is not None:
        palavras.append(atual)
    return palavras


def extrair_palavras(dados, arquivo):
    if isinstance(dados, list):
        return _normalizar_palavras(dados)
    if not isinstance(dados, dict):
        raise ValueError(
            f"{arquivo}: JSON precisa ser um objeto ou uma lista de palavras"
        )
    if isinstance(dados.get("transcription"), list):
        return _de_whisper_cpp(dados)
    for chave in ("words", "palavras"):
        if isinstance(dados.get(chave), list):
            return _normalizar_palavras(dados[chave])
    if isinstance(dados.get("segments"), list):
        coletadas = []
        for segmento in dados["segments"]:
            if isinstance(segmento, dict) and isinstance(segmento.get("words"), list):
                coletadas.extend(segmento["words"])
        if coletadas:
            return _normalizar_palavras(coletadas)
    raise ValueError(
        f"{arquivo}: formato de transcrição não reconhecido — use a saída JSON do "
        "whisper.cpp, o formato {words:[...]} ou uma lista [{text, start, end}]"
    )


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
                dados = json.load(f)
            palavras = extrair_palavras(dados, nome)
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            print(f"ERRO: falha ao ler '{caminho_json}': {exc}", file=sys.stderr)
            sys.exit(1)

        if not palavras:
            print(f"ERRO: nenhuma palavra encontrada em {caminho_json}", file=sys.stderr)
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
        if not palavras:
            print(
                f"ERRO: nenhuma palavra válida em {caminho_json} após saneamento",
                file=sys.stderr,
            )
            sys.exit(1)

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
