import React, {useRef, useState} from 'react';
import {
  Animated,
  FlatList,
  StatusBar,
  View,
  useWindowDimensions,
} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {ThemeTokens} from '../../theme/themes';
import {
  Button,
  Cookie,
  Icon,
  IconName,
  T,
  Tap,
  Wordmark,
  cookiePath,
} from '../../ui';
import {TextButton} from '../auth/kit';

/* The pictures are drawn on a 390 x 360 board and scaled to fit the stage. */
const ART_W = 390;
const ART_H = 360;

type Slide = {
  key: string;
  title: string;
  body: string;
  colors: (t: ThemeTokens) => [string, string];
  Art: React.FC<{t: ThemeTokens}>;
};

const place = (left: number, top: number) =>
  ({position: 'absolute', left, top} as const);

const Bubble = ({
  t,
  name,
  amount,
  tag,
  big,
}: {
  t: ThemeTokens;
  name: string;
  amount: string;
  tag: string;
  big?: boolean;
}) => {
  const [fill, ink] = big ? [t.owedC, t.onOwedC] : [t.oweC, t.onOweC];
  return (
    <Cookie
      path={big ? cookiePath(9, 4) : cookiePath(5, 6)}
      size={big ? 214 : 158}
      fill={fill}>
      <T
        v={big ? 'bodySemi' : 'labelSemi'}
        color={ink}
        style={{fontSize: big ? 17 : 15}}>
        {name}
      </T>
      <T
        v="h1"
        color={ink}
        style={
          big ? {fontSize: 34, lineHeight: 38} : {fontSize: 26, lineHeight: 30}
        }>
        {amount}
      </T>
      <T v="label" color={ink} style={{fontSize: big ? 15 : 14}}>
        {tag}
      </T>
    </Cookie>
  );
};

const SplitArt = ({t}: {t: ThemeTokens}) => (
  <>
    <View style={place(26, 20)}>
      <Bubble t={t} name="Bela" amount="₹1,200" tag="owes you" big />
    </View>
    <View style={place(206, 162)}>
      <Bubble t={t} name="Dev" amount="₹450" tag="you owe" />
    </View>
    <Cookie
      path={cookiePath(12, 3)}
      size={96}
      fill={t.brand}
      style={place(248, 12)}>
      <Icon name="plus" color={t.onBrand} size={24} weight={2.6} />
      <T v="labelSemi" color={t.onBrand} style={{fontSize: 14}}>
        Split
      </T>
    </Cookie>
  </>
);

const SettleArt = ({t}: {t: ThemeTokens}) => (
  <>
    <View
      style={[
        place(34, 12),
        {
          height: 34,
          paddingHorizontal: 14,
          borderRadius: 17,
          backgroundColor: t.surface,
          justifyContent: 'center',
        },
      ]}>
      <T v="labelSemi" style={{fontSize: 13}}>
        Goa Trip, simplified
      </T>
    </View>
    <View
      style={[
        place(34, 58),
        {
          width: 322,
          padding: 18,
          gap: 16,
          borderRadius: 30,
          backgroundColor: t.surface,
          shadowColor: t.shadow,
          shadowOpacity: 0.16,
          shadowRadius: 20,
          shadowOffset: {width: 0, height: 10},
          elevation: 6,
        },
      ]}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <Cookie path={cookiePath(4, 7)} size={52} fill={t.oweC}>
          <T v="bodyBold" color={t.onOweC}>
            CR
          </T>
        </Cookie>
        <View>
          <T v="label" color={t.muted}>
            You pay Chirag
          </T>
          <T v="h2" style={{fontSize: 32, lineHeight: 36}}>
            ₹600
          </T>
        </View>
      </View>
      <View
        style={{
          height: 60,
          borderRadius: 30,
          backgroundColor: t.surface2,
          justifyContent: 'center',
        }}>
        <View
          style={{
            position: 'absolute',
            left: 5,
            top: 5,
            width: 140,
            height: 50,
            borderRadius: 25,
            backgroundColor: t.brand + '55',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: 95,
            top: 5,
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: t.brand,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="arrow" color={t.onBrand} size={22} weight={2.6} />
        </View>
        <T
          v="labelSemi"
          color={t.muted}
          style={{position: 'absolute', left: 160}}>
          Slide to mark paid
        </T>
      </View>
    </View>
    <Cookie
      path={cookiePath(8, 4)}
      size={84}
      fill={t.brand}
      style={place(252, 226)}>
      <Icon name="check" color={t.onBrand} size={34} weight={3} />
    </Cookie>
  </>
);

const Category = ({
  t,
  icon,
  fill,
  ink,
  amount,
  left,
}: {
  t: ThemeTokens;
  icon: IconName;
  fill: string;
  ink: string;
  amount: string;
  left: number;
}) => (
  <View style={[place(left, 214), {alignItems: 'center', gap: 6}]}>
    <Cookie path={cookiePath(7, 4)} size={76} fill={fill}>
      <Icon name={icon} color={ink} size={28} weight={2.2} />
    </Cookie>
    <T v="bodyBold" color={t.onMoneyC}>
      {amount}
    </T>
  </View>
);

const MoneyArt = ({t}: {t: ThemeTokens}) => (
  <>
    <View
      style={[
        place(34, 12),
        {
          width: 322,
          padding: 22,
          gap: 14,
          borderRadius: 30,
          backgroundColor: t.money,
        },
      ]}>
      <T v="label" color={t.onMoney} style={{opacity: 0.8, fontSize: 15}}>
        My money, this month
      </T>
      <T v="h1" color={t.onMoney}>
        ₹16,590 left
      </T>
      <View
        style={{
          height: 10,
          borderRadius: 5,
          backgroundColor: t.dark ? '#00000022' : '#FFFFFF2E',
          overflow: 'hidden',
        }}>
        <View
          style={{
            width: '58%',
            height: 10,
            borderRadius: 5,
            backgroundColor: t.owedC,
          }}
        />
      </View>
    </View>
    <Category
      t={t}
      icon="food"
      fill={t.oweC}
      ink={t.onOweC}
      amount="₹4,210"
      left={40}
    />
    <Category
      t={t}
      icon="travel"
      fill={t.brandC}
      ink={t.onBrandC}
      amount="₹6,000"
      left={157}
    />
    <Category
      t={t}
      icon="home"
      fill={t.owedC}
      ink={t.onOwedC}
      amount="₹9,000"
      left={274}
    />
  </>
);

const SLIDES: Slide[] = [
  {
    key: 'split',
    title: 'Split anything, with anyone',
    body: 'Dinners, trips, rent. Add it once and Trakio works out who owes whom.',
    colors: t => [t.brandC, t.onBrandC],
    Art: SplitArt,
  },
  {
    key: 'settle',
    title: 'Settle up with one slide',
    body: 'See who owes whom in every group. Mark a payment with a slide, and undo it if you slip.',
    colors: t => [t.owedC, t.onOwedC],
    Art: SettleArt,
  },
  {
    key: 'money',
    title: 'Your own money, sorted',
    body: 'Your share of every split lands in your spending, right next to your own expenses.',
    colors: t => [t.moneyC, t.onMoneyC],
    Art: MoneyArt,
  },
];

/**
 * Three slides you swipe through. Each has a coloured stage whose picture
 * moves a little slower than the page, and the dots stretch as you go.
 */
const OnboardingScreen = ({navigation}) => {
  const t = useTokens();
  const {width} = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const x = useRef(new Animated.Value(0)).current;

  const stageW = width - 20;
  const stageH = Math.round(height * 0.55);
  const artTop = 76;
  const artH = stageH - artTop - 12;
  const scale = Math.min(stageW / ART_W, artH / ART_H, 1.15);
  const last = index === SLIDES.length - 1;

  const go = (to: number) => {
    list.current?.scrollToIndex({index: to, animated: true});
    setIndex(to);
  };

  const page = ({item, index: i}: {item: Slide; index: number}) => {
    const [fill, ink] = item.colors(t);
    const drift = x.interpolate({
      inputRange: [(i - 1) * width, i * width, (i + 1) * width],
      outputRange: [-width * 0.3, 0, width * 0.3],
      extrapolate: 'clamp',
    });
    return (
      <View style={{width, height}}>
        <View
          style={{
            marginHorizontal: 10,
            marginTop: 4,
            height: stageH,
            borderRadius: 40,
            backgroundColor: fill,
            overflow: 'hidden',
          }}>
          <View style={{position: 'absolute', left: 18, top: 18}}>
            <Wordmark color={ink} />
          </View>
          {height ? (
            <Animated.View
              style={{
                position: 'absolute',
                width: ART_W,
                height: ART_H,
                left: (stageW - ART_W) / 2,
                top: artTop + (artH - ART_H) / 2,
                transform: [{translateX: drift}, {scale}],
              }}>
              <item.Art t={t} />
            </Animated.View>
          ) : null}
        </View>
        <View style={{paddingHorizontal: 24, paddingTop: 26, gap: 10}}>
          <T
            v="h1"
            accessibilityRole="header"
            style={{fontSize: 34, lineHeight: 38}}>
            {item.title}
          </T>
          <T v="body" color={t.muted} style={{fontSize: 17, lineHeight: 24}}>
            {item.body}
          </T>
        </View>
      </View>
    );
  };

  const dots = (
    <View
      style={{flexDirection: 'row', gap: 8}}
      accessibilityLabel={`Page ${index + 1} of 3`}>
      {SLIDES.map((s, k) => {
        const range = [(k - 1) * width, k * width, (k + 1) * width];
        return (
          <Animated.View
            key={s.key}
            style={{
              height: 8,
              borderRadius: 4,
              width: x.interpolate({
                inputRange: range,
                outputRange: [8, 28, 8],
                extrapolate: 'clamp',
              }),
              backgroundColor: x.interpolate({
                inputRange: range,
                outputRange: [t.line, t.brand, t.line],
                extrapolate: 'clamp',
              }),
            }}
          />
        );
      })}
    </View>
  );

  return (
    <View
      style={{flex: 1, backgroundColor: t.bg}}
      onLayout={e => setHeight(e.nativeEvent.layout.height)}>
      <StatusBar
        barStyle={t.dark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      {height ? (
        <Animated.FlatList
          ref={list as any}
          data={SLIDES}
          keyExtractor={s => s.key}
          renderItem={page}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, i) => ({
            length: width,
            offset: width * i,
            index: i,
          })}
          onScroll={Animated.event([{nativeEvent: {contentOffset: {x}}}], {
            useNativeDriver: false,
          })}
          scrollEventThrottle={16}
          onMomentumScrollEnd={e =>
            setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
          }
        />
      ) : null}

      {!last ? (
        <Tap
          onPress={() => go(SLIDES.length - 1)}
          accessibilityLabel="Skip"
          style={{
            position: 'absolute',
            right: 28,
            top: 22,
            height: 40,
            paddingHorizontal: 16,
            borderRadius: 20,
            justifyContent: 'center',
            backgroundColor: t.dark ? '#00000055' : '#FFFFFF8C',
          }}>
          <T v="bodyBold" style={{fontSize: 15}}>
            Skip
          </T>
        </Tap>
      ) : null}

      <View
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 24,
          gap: 16,
        }}>
        {last ? (
          <>
            {dots}
            <View style={{gap: 4}}>
              <Button
                label="Get started"
                onPress={() => navigation.navigate('Signup')}
              />
              <TextButton
                label="I already have an account"
                onPress={() => navigation.navigate('SignIn')}
                style={{alignSelf: 'center', paddingVertical: 14}}
              />
            </View>
          </>
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            {dots}
            <Tap onPress={() => go(index + 1)} accessibilityLabel="Next">
              <Cookie path={cookiePath(9, 3)} size={72} fill={t.brand}>
                <Icon name="arrow" color={t.onBrand} size={26} weight={2.6} />
              </Cookie>
            </Tap>
          </View>
        )}
      </View>
    </View>
  );
};

export default OnboardingScreen;
