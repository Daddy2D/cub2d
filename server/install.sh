#!/bin/sh
# Один раз подготавливает права и ярлык CUBORO.
set -eu

DIR=$(cd "$(dirname "$0")" && pwd)
chmod +x "$DIR/start.sh" "$DIR/serve.py" "$DIR/check.sh"

ENTRY="[Desktop Entry]
Type=Application
Name=CUBORO
Comment=Офлайн-редактор CUBORO
Exec=\"$DIR/start.sh\"
Icon=applications-education
Terminal=false
Categories=Education;
"

DESKTOP="${XDG_DESKTOP_DIR:-}"
if [ -z "$DESKTOP" ] && command -v xdg-user-dir >/dev/null 2>&1; then
  DESKTOP=$(xdg-user-dir DESKTOP 2>/dev/null || true)
fi
if [ -z "$DESKTOP" ] || [ "$DESKTOP" = "$HOME" ]; then
  DESKTOP="$HOME/Desktop"
fi

if [ -d "$DESKTOP" ]; then
  printf '%s' "$ENTRY" >"$DESKTOP/CUBORO.desktop"
  chmod +x "$DESKTOP/CUBORO.desktop"
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP/CUBORO.desktop" metadata::trusted true >/dev/null 2>&1 || true
  fi
  echo "Ярлык на рабочем столе: $DESKTOP/CUBORO.desktop"
fi

APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$APPS"
printf '%s' "$ENTRY" >"$APPS/cuboro.desktop"
chmod +x "$APPS/cuboro.desktop"
echo "Пункт меню: $APPS/cuboro.desktop"
echo "Готово. Запуск: $DIR/start.sh"
