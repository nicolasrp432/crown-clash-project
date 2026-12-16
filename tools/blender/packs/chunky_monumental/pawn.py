from chunky_packs import build_pawn, export_ref_attrs

export_ref_attrs('pawn', globals())

def build():
    return build_pawn('chunky-monumental', 'ChunkyMonumentalPawn')
