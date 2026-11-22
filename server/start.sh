#!/bin/sh
# Запускает локальный офлайн-сервер CUBORO и открывает браузер.
set -eu

cd "$(dirname "$0")"
URL="http://127.0.0.1:8080/"
HEALTH="${URL}__cuboro_health"

fail() {
  echo "$1" >&2
  if command -v zenity >/dev/null 2>&1; then
    zenity --error --title="CUBORO" --text="$1" 2>/dev/null || true
  elif command -v xmessage >/dev/null 2>&1; then
    xmessage -center "$1" 2>/dev/null || true
  fi
  exit 1
}

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1 && python -c 'import sys; sys.exit(0 if sys.version_info[0] == 3 else 1)' 2>/dev/null; then
  PY=python
else
  fail "Не найден Python 3. Установите пакет python3 или обратитесь к разработчику."
fi

is_up() {
  "$PY" -c 'import sys,urllib.request; urllib.request.urlopen(sys.argv[1], timeout=1)' "$HEALTH" >/dev/null 2>&1
}

open_app() {
  "$PY" -c 'import sys,webbrowser; webbrowser.open(sys.argv[1])' "$URL" >/dev/null 2>&1 || true
}

if is_up; then
  open_app
  exit 0
fi

OPEN=1 nohup "$PY" serve.py dist >>cuboro.log 2>&1 &

i=0
while [ "$i" -lt 40 ]; do
  if is_up; then
    exit 0
  fi
  i=$((i + 1))
  sleep 0.25
done

fail "Сервер CUBORO не запустился. Проверьте cuboro.log в папке программы."
