"""Recipes for the hair styles fitted from Tripo models that came fused to a mannequin (SLTS test area).
src = name of the converted model in out/slts/hair2/<src>_60k.glb; strip/fit = options for slts_hair_strip.py / slts_fit_amy_hair.py"""
import os; CARDIGAN = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', '3d', 'characters', 'amy', 'parts', 'amy_cardigan_v1.glb'))
LONG = ' clear_body=1 over=' + CARDIGAN + ' long_front=1 drape=1 nape_down=0.772 back_liner=1'
RECIPES = {
    'twists': dict(src='passion_twists', file='amy_hair_018_purple_twists', item='amy_hair_018',
        strip='flood=1 grow=6 back_keep=1 skin_match=9 sheets=0.0015 min_piece=900',
        fit='up=y yaw=180 s=0.235 top=0.93 pin=0.023,0.579,-0.308,-0.001,0.816,0.079 deep=1.19 dz=0.0245 clear_front=0.04 body_cut=0.006 body_cut_back=0.012 shred=0.18 shred_r=0.012 shred_rounds=3 teeth=12 lift=0.3 front_raise=0.002 fuller=1.04,9 name=Amy_Hair_Purple_Twists' + LONG + ' drape_over=1'),
    'waves': dict(src='glossy_black_hairstyle', file='amy_hair_019_half_up_waves', item='amy_hair_019',
        strip='flood=1 grow=0 skin_match=9 skin_low=0.40 skin_only_low=0.40 sheets=0.0008 sheets_below=0.40 sheets_max=40 min_piece=900',
        fit='up=y yaw=180 s=0.30 top=0.93 pin=-0.013,0.77,-0.316,-0.001,0.872,0.083 clear_front=0.04 brow=0.85 shred=0.3 teeth=12 lift=0.3 tone=1.35,0.8 fuller=1.035,7 name=Amy_Hair_Half_Up_Waves' + LONG + ' drape_over=1'),
}
RECIPES.update({
    'braid': dict(src='black_braided_hairstyle', file='amy_hair_020_low_braid', item='amy_hair_020',
        strip='flood=1 grow=0 skin_match=25 skin_warm=10 min_piece=900',
        fit='up=y yaw=180 s=0.22 top=0.93 pin=0.002,0.494,-0.352,-0.001,0.818,0.079 clear_front=0.04 shred=0.3 teeth=12 lift=0.3 name=Amy_Hair_Low_Braid' + LONG.replace(' back_liner=1', '')),
    'silk': dict(src='dark-brown_silk_press', file='amy_hair_021_silk_press', item='amy_hair_021',
        strip='flood=1 grow=0 skin_match=9 sheets=0.0008 sheets_below=0.45 coarse=8 sheets_max=40 min_piece=900',
        fit='up=y yaw=180 s=0.255 top=0.93 pin=0.017,0.441,-0.272,-0.001,0.779,0.081 clear_front=0.065 front_len=0.752 front_len_z=-0.03 body_cut=0.008 body_cut_back=0.05 low_gap=0.012 shred=0.3 teeth=12 lift=0.3 fuller=1.035,7 name=Amy_Hair_Silk_Press' + LONG),
    'loose': dict(src='black_wavy_hairstyle', file='amy_hair_022_loose_waves', item='amy_hair_022',
        strip='flood=1 grow=0 skin_match=25 skin_warm=10 sheets=0.9 coarse=8 sheets_max=40 min_piece=900',
        fit='up=y yaw=180 s=0.241 top=0.93 pin=0.002,0.39,-0.33,-0.001,0.779,0.081 clear_front=0.04 shred=0.3 teeth=12 body_cut=0.006 body_cut_back=0.012 lift=0.3 name=Amy_Hair_Loose_Waves' + LONG + ' drape_over=1'),
    'straight': dict(src='straight_black_hair', file='amy_hair_023_straight_fringe', item='amy_hair_023',
        strip='flood=1 grow=0 skin_match=20 skin_warm=10 sheets=0.9 coarse=8 sheets_max=40 min_piece=900',
        fit='up=y yaw=180 s=0.27 wide=1.04 top=0.93 pin=0.013,0.425,-0.254,-0.001,0.779,0.081 clear_front=0.04 brow=0.85 behind_fringe=0.005 body_cut=0.008 body_cut_back=0.05 low_gap=0.012 shred=0.3 teeth=12 lift=0.3 fuller=1.035,7 name=Amy_Hair_Straight_Fringe' + LONG + ' drape_over=1'),
})
RECIPES['long'] = dict(src='long_black_hair', file='amy_hair_024_long_middle_part', item='amy_hair_024', strip='none',
    fit='up=y yaw=0 s=0.40 top=0.935 cz=0.012 cx=0.002 wrap=90,-90 wrap_top=0.94 clear_front=0.03 teeth=8 lift=0.3 lace=9,70 lace_cut=1 name=Amy_Hair_Long_Middle_Part' + LONG)
RECIPES['afro'] = dict(src='afro_hair', file='amy_hair_012_big_afro', item='amy_hair_012', strip='none', fit='up=z yaw=0 s=0.25 top=0.9925 cz=-0.004 cap_bright=70 hug_side=11,2 name=Amy_Hair_Big_Afro')
RECIPES['pony'] = dict(src='wavy_ponytail', file='amy_hair_016_ponytail', item='amy_hair_016', strip='none',
    fit='up=y yaw=37 s=0.45 wide=0.93 deep=1.12 top=0.985 cz=-0.035 cx=0.006 hug=0.3 straighten=1 tail_len=0.86 tail_thick=0.7 tail_from=0.002,0.95,-0.045 membrane=20 mirror_fill=0.009 mirror_y=0.80 mirror_near=0.012 mirror_front=0.03 combed=1.0,1.2 combed_to=0.002,0.95,-0.045 name=Amy_Hair_Ponytail')

# ---- Dec 16: the pack of 13 hair-only models (Amy_Complete_13_Hair_Styles_For_Claude.zip). No mannequin to strip: placement is by
# the head cavity (inner width about 0.30 of the model's height on the long styles -> s about 0.42), top of the hair 2 cm above her skull.
HAIR3 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'hair3', '')      # working copies made by slts_hair_pack13.py
RECIPES['long13'] = dict(src='n05_long_middle', dir=HAIR3, file='amy_hair_024_long_middle_part', item='amy_hair_024', strip='none',
    fit='up=y yaw=0 s=0.42 top=0.932 cz=0.012 cx=0.002 drop_grey=70,25 clear_front=0.03 teeth=8 lift=0.3 name=Amy_Hair_Long_Middle_Part' + LONG + ' drape_over=1')
RECIPES['silk13'] = dict(src='n06_silk_press', dir=HAIR3, file='amy_hair_021_silk_press', item='amy_hair_021', strip='none',
    fit='up=y yaw=0 s=0.30 top=0.935 cz=-0.020 cx=0.005 clear_front=0.04 teeth=8 lift=0.3 cap_bright=70 name=Amy_Hair_Silk_Press' + LONG + ' drape_over=1')
