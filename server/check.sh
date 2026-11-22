#!/bin/sh
# Краткая проверка ноутбука перед первым запуском.
echo "Архитектура: $(uname -m)"
echo "Система: $(uname -s -r)"

PY=""
if command -v python3 >/dev/null 2>&1; then
  PY=python3
  echo "Python: $($PY --version 2>&1)"
elif command -v python >/dev/null 2>&1; then
  PY=python
  echo "Python: $($PY --version 2>&1)"
else
  echo "Python: НЕ НАЙДЕН (нужен python3)"
fi

found=0
for browser in chromium chromium-browser google-chrome google-chrome-stable firefox firefox-esr yandex-browser; do
  if command -v "$browser" >/dev/null 2>&1; then
    echo "Браузер: $browser ($( "$browser" --version 2>/dev/null | head -n 1 ))"
    found=1
  fi
done
if [ "$found" -eq 0 ]; then
  echo "Браузер: команда не найдена (проверьте ярлык Chromium/Firefox)"
fi

if [ -n "$PY" ]; then
  if "$PY" -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",8080)); s.close()' >/dev/null 2>&1; then
    echo "Порт 8080: свободен"
  else
    echo "Порт 8080: занят"
  fi
else
  echo "Порт 8080: не проверен (нет Python)"
fi
