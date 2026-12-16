from chunky_packs import build_rook, export_ref_attrs

export_ref_attrs('rook', globals())

def build():
    return build_rook('chunky-monumental', 'ChunkyMonumentalRook')
