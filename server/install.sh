#!/bin/sh
# Один раз подготавливает права и ярлык Cub2D.
set -eu

DIR=$(cd "$(dirname "$0")" && pwd)
chmod +x "$DIR/start.sh" "$DIR/serve.py" "$DIR/check.sh"

ENTRY="[Desktop Entry]
Type=Application
Name=Cub2D
Comment=Офлайн-редактор Cub2D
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
  printf '%s' "$ENTRY" >"$DESKTOP/Cub2D.desktop"
  chmod +x "$DESKTOP/Cub2D.desktop"
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP/Cub2D.desktop" metadata::trusted true >/dev/null 2>&1 || true
  fi
  echo "Ярлык на рабочем столе: $DESKTOP/Cub2D.desktop"
fi

APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$APPS"
printf '%s' "$ENTRY" >"$APPS/cub2d.desktop"
chmod +x "$APPS/cub2d.desktop"
echo "Пункт меню: $APPS/cub2d.desktop"
echo "Готово. Запуск: $DIR/start.sh"
