from chunky_packs import build_king, export_ref_attrs

export_ref_attrs('king', globals())

def build():
    return build_king('chunky-monumental', 'ChunkyMonumentalKing')
