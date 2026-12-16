from chunky_packs import build_knight, export_ref_attrs

export_ref_attrs('knight', globals())

def build():
    return build_knight('chunky-monumental', 'ChunkyMonumentalKnight')
