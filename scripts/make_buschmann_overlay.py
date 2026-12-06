# Website figure: NSTherm, run with the time steps of the published run
# (NSCool's default steps, benchmarks/axion_buschmann2022/coarse_steps.jl, variant coarse_T),
# drawn over Fig. 2 of Buschmann et al. (2022).
# The paper's curve labels are blanked in the screenshot and redrawn clear of the curves.
# Run from the NSTherm-website folder:  python3 scripts/make_buschmann_overlay.py
import csv, sys
from pathlib import Path
import numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

here = Path(__file__).resolve().parent.parent
B = Path(sys.argv[1]) if len(sys.argv) > 1 else here.parent / 'NSTherm' / 'benchmarks' / 'axion_buschmann2022'
LSUN = 3.828e33
SCREENSHOT_CAL = (137.5, 178.2, 160.0, 54.94)   # as in compare.py
purple, grey = '#7b3294', '#7a7a7a'

with open(B / 'curves_coarse_steps.tsv') as f:
    rows = list(csv.reader(f, delimiter='\t'))
data = np.array(rows[1:], dtype=float)
col = {h: data[:, i] for i, h in enumerate(rows[0])}
t = col['t_yr']

shot = plt.imread(B / 'reference' / 'Fig2_Buschmann2022.png')[..., :3].copy()
x0, dx, y0, dy = SCREENSHOT_CAL
x1 = int(round(x0 + dx * (np.log10(2e6) - 1)))
ya, yb = int(round(y0 - dy * 1.0)), int(round(y0 + dy * 8.0))
crop = shot[ya:yb + 1, int(round(x0)):x1 + 1]

# --- blank the paper's labels L_nu, L_a, L_gamma (crop pixel coordinates) ---
dark = crop.sum(2) < 1.5
def line_fit(xs, y_guess, half=6):
    """Straight-line fit to the curve pixels nearest y_guess(x) in columns xs."""
    px, py = [], []
    for x in xs:
        ys = np.nonzero(dark[:, x])[0]
        ys = ys[np.abs(ys - y_guess(x)) <= half]
        if ys.size:
            px.append(x); py.append(ys.mean())
    return np.polyfit(px, py, 1)
side = list(range(150, 200)) + list(range(285, 335))
fits = [line_fit(side, lambda x: 5 + 0.444 * x),        # L_nu (dotted)
        line_fit(side, lambda x: 55 + 0.333 * x),       # L_a (solid)
        line_fit(side, lambda x: 229 + 0.11 * x, 10)]   # L_gamma (dashed)
boxes = [(222, 285, 62, 114), (198, 265, 125, 180), (198, 265, 258, 312)]   # x0, x1, y0, y1
for bx0, bx1, by0, by1 in boxes:
    for x in range(bx0, bx1):
        for y in range(by0, by1):
            if min(abs(y - np.polyval(p, x)) for p in fits) > 3.5:
                crop[y, x] = 1.0

fig, a = plt.subplots(figsize=(7, 5.5))
a.imshow(crop, alpha=0.5, aspect='auto', extent=[1.0, np.log10(2e6), -4.0, 5.0])
for key, ls in (('L_nu', ':'), ('L_ax', '-'), ('L_phot', '--')):
    a.plot(np.log10(t), np.log10(np.maximum(col[f'coarse_T|{key}'], 1e-300) / LSUN), color=purple, ls=ls, lw=1.5)

# labels, in crop pixels (x, y) -> data coordinates; placed clear of all curves
px2d = lambda x, y: (1.0 + x / dx, 5.0 - y / dy)
for lab, (x, y) in ((r'$L_\nu^\infty$', (262, 72)), (r'$L_a^\infty$', (232, 182)), (r'$L_\gamma^\infty$', (232, 305))):
    a.text(*px2d(x, y), lab, fontsize=17, color='#555555', ha='center', va='center')

a.set_xlim(1.0, np.log10(2e6)); a.set_ylim(-4, 5)
a.set_xticks(range(1, 7)); a.set_xticklabels([rf'$10^{k}$' for k in range(1, 7)])
a.set_yticks(range(-4, 6, 2)); a.set_yticklabels([rf'$10^{{{k}}}$' for k in range(-4, 6, 2)])
a.set_xlabel('Age [yr]'); a.set_ylabel(r'$L^\infty$ [$L_\odot$]')
handles = [Line2D([], [], color=grey, lw=2, label='Buschmann et al. (2022)'),
           Line2D([], [], color=purple, lw=1.8, label='NSTherm')]
a.legend(handles=handles, fontsize=10, loc='lower left', framealpha=0.9)
fig.tight_layout()
out = here / 'images' / 'axion_buschmann2022.png'
out.parent.mkdir(exist_ok=True)
fig.savefig(out, dpi=150)
print('wrote', out)
