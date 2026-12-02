import sys, fitz
pdf = fitz.open(r"C:/Users/natha/Downloads/Rifts- Dimension Book 4 Skraypers.pdf")
out = sys.argv[1]
dpi = int(sys.argv[2])
for spec in sys.argv[3:]:
    # spec: page[:col] where col is L or R (half width)
    if ':' in spec:
        p, col = spec.split(':')
    else:
        p, col = spec, ''
    page = pdf[int(p) - 1]
    r = page.rect
    if col == 'L':
        clip = fitz.Rect(r.x0, r.y0, r.x1 / 2 + 10, r.y1)
    elif col == 'R':
        clip = fitz.Rect(r.x1 / 2 - 10, r.y0, r.x1, r.y1)
    else:
        clip = r
    pix = page.get_pixmap(dpi=dpi, clip=clip)
    pix.save(f"{out}/r{int(p):03d}{col}.png")
    print(f"{out}/r{int(p):03d}{col}.png", pix.width, pix.height)
