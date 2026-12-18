import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Option} from '../../services/moneyApi';
import {Icon, Sheet, T, Tap, categoryIcon, useSnack} from '../../ui';

/** How long to wait after the last letter before asking for a guess. */
const PAUSE = 350;

/** Every category, in the server's order. */
export const useCategories = () => {
  const [all, setAll] = useState<Option[]>([]);
  useEffect(() => {
    moneyApi
      .options()
      .then(o => setAll(o.categories))
      .catch(() => {});
  }, []);
  return all;
};

/**
 * The category of something being added. It follows the note with a guess
 * until someone picks one; then their choice stays. `kind` is the icon of a
 * suggestion that was tapped, which settles it without a guess.
 */
export const useCategory = (note: string, kind?: string) => {
  const all = useCategories();
  const [own, setOwn] = useState<{id: number; byHand: boolean} | null>(null);
  const [guess, setGuess] = useState<{note: string; id: number | null}>({
    note: '',
    id: null,
  });

  const text = note.trim();
  useEffect(() => {
    if (own) {
      return;
    }
    if (!text) {
      setGuess({note: '', id: null});
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      moneyApi
        .guessCategory(text)
        .then(id => current && setGuess({note: text, id}))
        // No guess is fine: the server tries again when it is saved.
        .catch(() => current && setGuess({note: text, id: null}));
    }, PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, own]);

  const fit = kind ? all.find(c => categoryIcon(c.name) === kind)?.id : null;
  const others = all.find(c => categoryIcon(c.name) === 'other');
  const guessed = guess.id ?? fit ?? null;
  const shown = all.find(c => c.id === (own?.id ?? guessed)) ?? others;

  /** Chosen by hand. */
  const pick = useCallback((id: number) => setOwn({id, byHand: true}), []);
  /** Already saved like this, so it isn't guessed again. */
  const keep = useCallback(
    (id?: number | null) => setOwn(id ? {id, byHand: false} : null),
    [],
  );

  const fields = useMemo(() => {
    if (own) {
      return {category: own.id, categoryPicked: own.byHand};
    }
    // A guess for an earlier note is left out; the server makes a new one.
    const fresh = guess.note === text ? guessed : null;
    return {category: fresh ?? (text ? undefined : others?.id)};
  }, [own, guess, guessed, text, others]);

  return {
    all,
    shown,
    auto: !own && guessed !== null,
    unsure: !own && guessed === null,
    pick,
    keep,
    fields,
    /** What to call it when nothing was typed. */
    fallbackNote: own || guessed ? shown?.name ?? 'Expense' : 'Expense',
  };
};

/** All the categories, two to a row. */
export const CategorySheet = ({
  visible,
  onClose,
  all,
  value,
  onPick,
  money,
}: {
  visible: boolean;
  onClose: () => void;
  all: Option[];
  value?: number | null;
  onPick: (option: Option) => void;
  money?: boolean;
}) => {
  const t = useTokens();
  return (
    <Sheet visible={visible} onClose={onClose} label="Category">
      <View style={{gap: 4}}>
        <T v="h2">Category</T>
        <T v="label" color={t.muted}>
          Pick one and Trakio will remember it for next time.
        </T>
      </View>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {all.map(option => {
          const on = option.id === value;
          const ink = on ? (money ? t.onMoney : t.onBrand) : t.text;
          return (
            <View key={option.id} style={{width: '48.5%', flexGrow: 1}}>
              <Tap
                onPress={() => onPick(option)}
                accessibilityLabel={option.name}
                accessibilityState={{selected: on}}
                style={{
                  height: 60,
                  paddingHorizontal: 14,
                  borderRadius: on ? 28 : 18,
                  backgroundColor: on
                    ? money
                      ? t.money
                      : t.brand
                    : t.surface2,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}>
                <Icon name={categoryIcon(option.name)} size={21} color={ink} />
                <T
                  v="labelSemi"
                  color={ink}
                  numberOfLines={1}
                  style={{flex: 1}}>
                  {option.name}
                </T>
              </Tap>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
};

/** One button that shows the category, says if it was a guess, and opens all. */
export const CategoryButton = ({
  category,
  note,
  money,
}: {
  category: ReturnType<typeof useCategory>;
  note: string;
  money?: boolean;
}) => {
  const t = useTokens();
  const say = useSnack();
  const [open, setOpen] = useState(false);
  const {all, shown, auto, unsure, pick} = category;
  const [bg, ink] = !auto
    ? [t.surface, t.text]
    : money
    ? [t.moneyC, t.onMoneyC]
    : [t.brandC, t.onBrandC];
  const name = shown?.name ?? 'Category';
  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        disabled={!all.length}
        scaleTo={0.98}
        accessibilityLabel={`Category: ${name}${
          auto ? ', chosen for you' : ''
        }. Change`}
        style={{
          height: 56,
          paddingHorizontal: 16,
          borderRadius: 24,
          backgroundColor: bg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <Icon name={categoryIcon(shown?.name)} color={ink} />
        <T v="bodySemi" color={ink} numberOfLines={1} style={{flex: 1}}>
          {name}
        </T>
        {auto ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
            <Icon name="sparkle" size={16} color={ink} />
            <T v="labelSemi" color={ink}>
              Auto
            </T>
          </View>
        ) : unsure ? (
          <T v="label" color={t.muted}>
            Pick one
          </T>
        ) : null}
        <Icon name="down" size={18} color={ink} weight={2.4} />
      </Tap>
      <CategorySheet
        visible={open}
        onClose={() => setOpen(false)}
        all={all}
        value={unsure ? null : shown?.id}
        money={money}
        onPick={option => {
          pick(option.id);
          setOpen(false);
          if (note.trim()) {
            say(`Next time, “${note.trim()}” goes to ${option.name}`);
          }
        }}
      />
    </>
  );
};
