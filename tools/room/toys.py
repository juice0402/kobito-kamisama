"""机と棚の上のボクセル模型。向きは手前が -Y、足元が高さ 0。"""
from blocks import box, group, TINTS, CREAM, RED, BLUE, GOLD, MINT, ORANGE, NAVY, AQUA, OAK, MAPLE

BRASS = 'brass:f7b339'
SUGAR = 'fff9e7'
DARK = '38212a'


def stamp(rows, palette, depth=.22):
    """正面に積む模様。同じ色が続くマスを横にまとめる。"""
    for i, row in enumerate(rows):
        x = 0
        while x < len(row):
            end = x+1
            while end < len(row) and row[end] == row[x]:
                end += 1
            if row[x] in palette:
                box((x+end-len(row))/2, 0, (len(rows)-1)/2-i,
                    end-x, depth, 1, palette[row[x]], .024)
            x = end


def star(color=GOLD):
    stamp(('....*....', '...***...', '...***...', '*********',
           '.*******.', '..*****..', '..*****..', '.***.***.', '.**...**.'), {'*': color}, 1.1)


def wheel(base, rim, hub):
    for y, w, h in ((0, 4, 6), (0, 6, 4), (-.4, 4, 2), (-.4, 2, 4)):
        box(0,y,0,w,.8,h,base if not y else rim)
    box(0,-.8,0,1.7,.75,1.7,hub)


def bear():
    # 手足のパッド、口元と耳を一段だけ前に出す。
    fur, tan, rose = 'bf6534', 'ffbd72', 'ed875c'
    box(0,.25,4.25,8.6,6.6,7.5,fur,.22)
    box(0,-3.12,4.05,5,1,5,tan)
    for a in (-1,1):
        box(4.8*a,-.5,4.45,2.5,4,4.8,fur,.18)
        box(3.65*a,-3.1,2.15,3.9,4.7,4.3,fur,.2)
        box(3.65*a,-5.45,2.05,2.35,.6,2.45,tan)
        box(4.9*a,0,14.5,3.5,3.8,3.7,fur,.17)
        box(4.9*a,-1.97,14.6,2,.34,2,rose)
    box(0,0,11.45,9.6,7.8,8.2,fur,.13)
    box(0,0,11.36,11.4,7.7,5.8,fur,.12)
    box(0,-4,10.3,5.2,1.3,3.25,'ffe4b8')
    box(0,-4.9,10.9,1.65,.7,1.1,DARK)
    box(0,-4.7,10,.36,.2,1.13,DARK)
    for a in (-1,1):
        box(2.96*a,-4,12.25,1.02,.53,1.26,DARK)
        box(2.96*a-.16,-4.28,12.52,.34,.1,.36,SUGAR)
        box(4.2*a,-4,10.54,1.48,.24,.78,rose)
        box(2.07*a,-4.41,7.23,2.46,1.12,2.32,RED)
        box(1.7*a,-4.27,5.8,1.25,.59,2.36,'b51f30')
    box(0,-4.55,7.25,2.1,1.45,1.85,'fc5c30')
    box(0,-5.32,7.25,.85,.31,.85,BRASS)


def rocket():
    box(0,0,2.2,5,5,2,NAVY)
    for z, w, h, c in ((3.8,6,2.3,RED), (9.7,7,9.5,CREAM), (14.9,7,1.6,RED),
                       (16.9,5,2.4,RED), (18.9,3,1.7,RED), (20.7,2.8,2,BRASS)):
        box(0,0,z,w,w-2,h,c)
        box(0,0,z,w-2,w,h,c)
    for sign in (-1,1):
        for i in range(3):
            box((4+i)*sign,0,5-i,1.25,2,6,RED)
        box(5.65*sign,0,.4,2.1,2.6,.8,NAVY)
    with group(0,-3.55,10.5,size=.85):
        wheel(BRASS, NAVY, '41b6de')
    box(-.47,-4.62,11.06,.69,.2,.66,SUGAR)


def train():
    box(0,0,3,16,6,1.45,RED)
    box(-2.75,0,6,9.3,5.45,4.8,'188589')
    for x in (-6.4,-2):
        box(x,0,6,1,5.7,5,BRASS)
    box(4.4,0,5.4,6.6,6,4.2,'21529a')
    for x in (1.8,7):
        box(x,0,9.2,1.3,5.9,4.5,GOLD)
    box(4.4,0,11.8,8.3,7.3,1.36,RED)
    box(-4,0,9.8,2.8,2.8,3.5,NAVY)
    box(-4,0,11.55,4,4,1.18,'28394b')
    box(-7.5,0,6,.75,3,2.97,GOLD)
    box(-8,0,6,.6,1.84,1.82,'bulb:ffb12a')
    for x in (-5.55,-.9,4.66):
        with group(x,-3.1,2.18,size=.72):
            wheel(NAVY, RED, GOLD)
    box(-.45,-4.13,2.18,10.6,.32,.58,CREAM)


def bot():
    steel = '98ced4'
    box(0,0,7,7.7,5,6,AQUA)
    box(0,0,12.92,10,6,6.3,steel,.14)
    box(0,-3.16,13.25,8.3,.6,3.6,NAVY)
    box(0,0,17,1,1,3,BRASS)
    box(0,0,19,2,2,2,RED)
    for i in (-1,1):
        box(i*5.6,0,13,1.6,4.6,3.7,RED)
        box(i*2,-3.6,13.32,1.31,.33,1.91,'bulb:70fff5')
        box(i*5.2,0,7,2,3,4,steel)
        box(i*5.2,0,4.32,2.5,3.5,2.4,'3874a4')
        box(i*2,0,3,2.7,4,3.3,steel)
        box(i*2,-.56,1,3.4,5.26,2,NAVY)
    for i, c in enumerate([RED, GOLD, CREAM]):
        box(i*1.9-1.9,-2.71,7,1.37,.55,1.5,c)


def plane():
    box(0,0,0,15.5,3,3,RED)
    box(0,0,0,14.8,4.7,1.77,RED)
    box(-.1,0,1.65,5,2.7,1.1,NAVY)
    box(-2,0,2.47,1.5,2.3,1.1,'9adfde')
    box(-2.5,0,-1.03,5,23,1.16,GOLD)
    box(-2.5,0,-1.03,6.9,19,1.18,GOLD)
    box(6.85,0,1,3.69,1,5.8,RED)
    box(6.88,0,2.46,3.73,1.07,.97,CREAM)
    box(6.7,0,.73,3.84,10,.76,RED)
    box(-7.94,0,0,1.38,4,4,CREAM)
    with group(-9,0,0,pitch=25):
        box(0,0,0,.89,1.04,9.57,NAVY)
        box(-.76,0,0,1.4,1.64,1.63,BRASS)
        for a in (-1,1):
            box(0,0,4.32*a,.92,1.07,1,GOLD)
    for a in (-1,1):
        box(-2.6,9.3*a,-1,5,1.1,1.26,CREAM)
        with group(-4,2.55*a,-2.75,size=.52):
            wheel(NAVY, BRASS, RED)


def brick(color, n=2, m=2):
    box(0,0,1.61,3*n,3*m,3.22,color,.14)
    for i in range(n):
        for j in range(m):
            box((i-(n-1)/2)*3,(j-(m-1)/2)*3,3.57,1.77,1.77,.84,color,.12)


def cube(color):
    box(0,0,3.8,7.6,7.6,7.6,color,.19)
    box(0,-3.8,3.8,6.2,.33,6.2,CREAM)
    with group(0,-4,3.84,size=.52):
        star(color)


def books(colors):
    x = 0
    for i, color in enumerate(colors):
        h, w = [12,14,13,11,13,12][i%6], [2,2.5,3,1.85][i%4]
        with group(x+w/2,0,0):
            box(0,0,h/2,w-.06,7.5,h,color)
            box(0,.25,h,w-.53,6.59,.05,'efd399',0)
            for z in (1.4,2.1,h-1.5):
                box(0,-3.76,z,w-.09,.1,.31,CREAM)
            box(0,-3.78,h*.63,w*.56,.13,h*.27,CREAM)
        x += w


def plant(color, bloom=False):
    box(0,0,2.5,6.5,6.5,5,color,.18)
    box(0,0,5.25,7.5,7.5,1.6,color,.2)
    box(0,0,6.1,6.2,6.2,.32,'593021')
    for i in range(8):
        green = ['519741','99c638','439c68','23825c'][i%4]
        with group(0,0,6.2,i*137,1-i*.041):
            steps = i%3+2
            for j in range(steps):
                box(.9*j,0,1+j*1.62,2.1,1.47,2,green)
            box(.9*steps,0,1+steps*1.62,1.61,1.25,2,green)
    if bloom:
        for x,z in ((-1.86,14),(1.68,12.1)):
            box(x,.1,z-3,.51,.53,6,'458037')
            box(x,0,z,4,1.1,2,CREAM)
            box(x,0,z,2,1,4,CREAM)
            box(x,-.76,z,1.81,.8,1.81,GOLD)


def pencils():
    for i in range(8):
        with group(0,0,0,i*45):
            box(4.25,0,5,.83,3.6,10,'15889a')
            for z in (1,9.55):
                box(4.25,0,z,1,3.76,.84,'65dacc')
    for i, c in enumerate(TINTS+(RED, MINT, ORANGE)):
        with group(0,0,5,i*137):
            with group(1.6,0,0,roll=7+i%3*5):
                h = 13+i%4*1.57
                box(0,0,h/2,1.45,1.45,h,c)
                box(0,0,h+.5,1.45,1.45,1,MAPLE)
                box(0,0,h+1.4,.99,.99,.81,MAPLE)
                box(0,0,h+2.11,.57,.57,.61,c)
    with group(0,-4.7,5,size=.49):
        star(CREAM)


def cog(rim=BRASS):
    for i in range(8):
        with group(0,0,0,i*45):
            box(2,0,.55,1.7,2.04,1.1,rim)
            box(3,0,.55,1.44,1,1.1,rim)


def lamp():
    # 取っ手のある関節式の工作灯。照明の位置は build.py と合わせる。
    box(0,0,1,16,12,2,NAVY,.21)
    box(0,0,2.2,12,8,1.2,AQUA)
    box(0,0,5,2.5,2.5,6,NAVY)
    for x,z in ((0,7),(5,25),(-7,34)):
        box(x,0,z,4.2,4.8,4.1,AQUA)
        box(x,-2.6,z,2.2,.86,2.2,BRASS)
    with group(2.5,0,16,roll=15):
        box(0,0,0,1.93,2.6,18,NAVY)
    with group(-1,0,29.5,roll=-53):
        box(0,0,0,2,2,15,NAVY)
    with group(-10,0,30,roll=34):
        for i,w in enumerate((15,13,11,9,7)):
            box(0,0,i*1.52-2.5,w,w,1.55,'ffbc31')
        box(0,0,-3.67,13,13,1.14,'bulb:ffbe43')
        box(0,0,-4.39,6,6,1.35,'bulb:fff4a5')


def fort():
    box(0,0,1.04,30,12,2.08,'2a859a')
    for i in (-1,1):
        with group(10*i,0,2):
            box(0,0,6.3,7,7,12.6,'f7ac49')
            for z in (3,10):
                box(0,0,z,7.5,7.5,1,'df6339')
            box(0,-3.63,7,2,.51,3,NAVY)
            for j in range(5):
                box(0,0,13.5+j*1.5,10-j*2,10-j*2,1.5,RED)
            box(0,0,23,.56,.56,8,BRASS)
            box(2,0,25.7,4,.7,2.78,AQUA)
        box(4.94*i,0,6.3,3.27,6.6,8.6,CREAM)
    box(0,0,12.5,13.5,6.6,4.2,CREAM)
    for x in (-5.45,0,5.45):
        box(x,0,16,2.6,6.6,3,CREAM)
    with group(0,-3.67,12.5,size=.46):
        star(BRASS)


def kit():
    # 留め金つきの工具箱
    box(0,0,5.08,22,13,10.16,'9e302d')
    box(0,0,9.55,22.6,13.8,3.5,'ee5639')
    box(0,0,11.9,20,12,1.5,'ef6642')
    box(0,0,15,10.3,1.75,1.47,NAVY)
    for a in (-1,1):
        box(a*4.37,0,13.6,1.58,1.9,3.27,NAVY)
        box(a*7.38,-6.95,8,2.34,1,4.29,BRASS)
        box(a*7.38,-7.48,7,1.65,.26,.94,CREAM)


def spool(col):
    for z in (.55,6.25):
        box(0,0,z,6,6,1.1,MAPLE)
    box(0,0,3.4,5,5,5,col)
    box(0,0,6.84,1,1,.14,NAVY)
