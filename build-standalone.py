from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text()
css = (root / "style.css").read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
for name in ("theme.js", "cover-art.js", "arcade-games.js", "puzzle-games.js", "extra-games.js", "more-puzzles.js", "more-arcade.js", "multiplayer.js", "card-and-physics.js", "rewards.js", "platform.js"):
    code = (root / name).read_text().replace("</script", "<\\/script")
    html = html.replace('<script src="' + name + '"></script>', "<script>\n" + code + "\n</script>")
(root / "Oyun_Kutusu.html").write_text(html)
print("Oyun_Kutusu.html hazır.")
