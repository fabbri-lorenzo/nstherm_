# Website figure: NSTherm (run with NSCool's physics choices and NSCool's
# time-step control, on NSCool's structure) against unmodified NSCool with its
# default time steps, for a selection of stars.
# Data: NSTherm/benchmarks/nscool_matrix/curves.tsv
# Run from the NSTherm-website folder:  python3 scripts/make_nscool_comparison.py
from pathlib import Path
import csv, numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

here = Path(__file__).resolve().parent.parent
tsv = here.parent / 'NSTherm' / 'benchmarks' / 'nscool_matrix' / 'curves.tsv'

PAIR = {'np': 'no pairing',
        'sf': 'SFB / a / T73',
        'g55': 'SFB / Gauss 5.5 / CCDK'}
# (case, colour, envelope)
CASES = [('APR_1.0_np',        '#0072B2', 'iron'),
         ('APR_1.4_sf_eta7',   '#E69F00', 'accreted'),
         ('APR_1.4_g55',       '#CC79A7', 'iron'),
         ('DD2_1.8_sf',        '#009E73', 'iron'),
         ('IOF_BSk21_1.8_sf',  '#D55E00', 'iron'),
         ('APR_2.1_np',        '#000000', 'iron')]

data = {}
with open(tsv) as f:
    r = csv.DictReader(f, delimiter='\t')
    for row in r:
        data.setdefault(row['case'], []).append((float(row['t_yr']), float(row['Ts_NSCool_default']), float(row['Ts_NSTherm_steps'])))

def label(case, env):
    if case.endswith('_eta7'):
        case = case[:-5]
    eos, m, p = case.rsplit('_', 2)
    eos = eos.replace('IOF_', '')
    return f'{eos} {m} M$_\\odot$, {PAIR[p]}' + (', accreted envelope' if env == 'accreted' else '')

ink, ink2 = '#191919', '#666666'
plt.rcParams.update({'font.size': 11, 'axes.edgecolor': '#999999', 'axes.labelcolor': ink,
                     'xtick.color': ink2, 'ytick.color': ink2})
fig, a = plt.subplots(figsize=(8.0, 5.6))
for case, col, env in CASES:
    d = np.array(data[case]); d = d[d[:, 0].argsort()]
    a.loglog(d[:, 0], d[:, 2], color=col, lw=2.2, label=label(case, env))
    a.loglog(d[::4, 0], d[::4, 1], ls='none', marker='o', ms=5, mfc='white', mec=col, mew=1.3)
a.set_ylabel(r'$T_s^\infty$ [K]')
a.set_xlabel('age [yr]')
a.set_xlim(1e-2, 3e6); a.set_ylim(2e4, 7e6)
a.grid(True, which='major', color='#e6e6e6', lw=0.6)
a.spines['top'].set_visible(False); a.spines['right'].set_visible(False)
leg1 = a.legend(frameon=False, loc='lower left', fontsize=9.5, title='star, pairing (n¹S₀ / n³P₂ / p¹S₀)',
                title_fontsize=9.5)
leg1._legend_box.align = 'left'
a.add_artist(leg1)
style = [Line2D([], [], color=ink2, lw=2.2, label="NSTherm, NSCool's time steps"),
         Line2D([], [], ls='none', marker='o', ms=5, mfc='white', mec=ink2, mew=1.3, label='NSCool, default time steps')]
a.legend(handles=style, frameon=False, loc='upper right', fontsize=10)
fig.tight_layout()
fig.savefig(here / 'images' / 'nscool_comparison.png', dpi=150)
