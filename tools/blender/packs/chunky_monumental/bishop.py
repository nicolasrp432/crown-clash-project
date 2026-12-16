from chunky_packs import build_bishop, export_ref_attrs

export_ref_attrs('bishop', globals())

def build():
    return build_bishop('chunky-monumental', 'ChunkyMonumentalBishop')
