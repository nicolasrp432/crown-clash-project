from chunky_packs import build_queen, export_ref_attrs

export_ref_attrs('queen', globals())

def build():
    return build_queen('chunky-monumental', 'ChunkyMonumentalQueen')
