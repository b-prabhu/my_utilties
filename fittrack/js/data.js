/* FitTrack — seed and reference data.
   Everything here is either the owner's supplied data (profile, schedule, targets,
   breakfast of 2026-12-07) or generic reference data (food library, MET values).
   Seed data is written to storage once only; it never overwrites existing records. */
(() => {
  const FT = (window.FT = window.FT || {});
  FT.SCHEMA_VERSION = 1;

  FT.DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  FT.DOW_LABEL = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
  FT.DOW_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  FT.seedProfile = () => ({
    name: '',
    sex: 'male',
    age: 44,
    heightCm: 173,
    weightKg: 73,
    activityLevel: 'very',
    fitnessLevel: 'Advanced badminton player',
    timeZone: 'Asia/Kolkata',
    measureUnit: 'cm',
    startDate: '2026-12-07',
    programmeWeeks: 12,
    deficitMin: 300,
    deficitMax: 400,
    weeklyLossMin: 0.2,
    weeklyLossMax: 0.4,
    proteinPerKg: 2,
    fibreMin: 30, fibreMax: 35,
    waterMinL: 2.5, waterMaxL: 3.5,
    sleepMinH: 7, sleepMaxH: 9,
    weeklyBudget: 16500,
    objective: 'Body recomposition',
    goals: [
      'Reduce belly fat and love handles (through overall fat loss; spot reduction is not possible)',
      'Reduce overall body fat percentage',
      'Maintain or increase lean muscle mass',
      'Improve abdominal definition',
      'Maintain and improve badminton performance',
      'Improve strength, endurance and core stability',
      'Maintain a sustainable calorie deficit',
      'Avoid excessive weight loss and muscle loss'
    ],
    targetWeightKg: null,
    targetWaistCm: null,
    targetBodyFat: null
  });

  FT.ACTIVITY = {
    sedentary: { label: 'Sedentary', factor: 1.2 },
    light: { label: 'Lightly active', factor: 1.375 },
    moderate: { label: 'Moderately active', factor: 1.55 },
    very: { label: 'Very active', factor: 1.725 },
    extra: { label: 'Extremely active', factor: 1.9 }
  };

  FT.seedTargets = () => ({
    mon: { kcal: 2350, p: 150, c: 280, f: 70 },
    tue: { kcal: 2350, p: 150, c: 280, f: 70 },
    wed: { kcal: 2200, p: 150, c: 265, f: 60 },
    thu: { kcal: 2350, p: 150, c: 280, f: 70 },
    fri: { kcal: 2350, p: 150, c: 280, f: 70 },
    sat: { kcal: 2450, p: 150, c: 305, f: 70 },
    sun: { kcal: 2450, p: 150, c: 305, f: 70 }
  });

  FT.seedSchedule = () => {
    const rows = [
      ['mon', 'badminton', '05:00', '06:00'], ['mon', 'strength', '06:30', '07:15'],
      ['tue', 'badminton', '05:00', '06:00'], ['tue', 'strength', '06:30', '07:15'],
      ['wed', 'badminton', '05:00', '06:00'],
      ['thu', 'badminton', '05:00', '06:00'], ['thu', 'strength', '06:30', '07:15'],
      ['fri', 'badminton', '05:00', '06:00'], ['fri', 'strength', '06:30', '07:15'],
      ['sat', 'badminton', '05:00', '07:00'],
      ['sun', 'badminton', '05:00', '07:00']
    ];
    return rows.map(([dow, activity, start, end]) => ({
      id: `sch-${dow}-${activity}`, dow, activity,
      label: activity === 'badminton' ? 'Badminton' : 'Core / Strength',
      start, end
    }));
  };

  FT.seedMealSchedule = () => ([
    { id: 'ms1', time: '04:30', meal: 'pre', label: 'Pre-workout', kcal: 100 },
    { id: 'ms2', time: '06:00', meal: 'recovery', label: 'Recovery snack', kcal: 150 },
    { id: 'ms3', time: '07:30–09:00', meal: 'breakfast', label: 'Breakfast', kcal: 550 },
    { id: 'ms4', time: '12:30–13:30', meal: 'lunch', label: 'Lunch', kcal: 650 },
    { id: 'ms5', time: '16:00', meal: 'snack', label: 'Evening snack', kcal: 250 },
    { id: 'ms6', time: '19:00', meal: 'dinner', label: 'Dinner', kcal: 650 }
  ]);

  FT.MEALS = [
    ['pre', 'Pre-workout'], ['recovery', 'Recovery snack'], ['post', 'Post-workout'],
    ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['snack', 'Evening snack'],
    ['dinner', 'Dinner'], ['beverage', 'Beverage'], ['late', 'Late-night snack'], ['other', 'Other']
  ];
  FT.MEAL_LABEL = Object.fromEntries(FT.MEALS);

  FT.UNITS = ['g', 'kg', 'ml', 'l', 'cup', 'tbsp', 'tsp', 'piece', 'serving', 'slice', 'scoop', 'glass', 'ladle'];
  FT.BASE_UNIT_G = { g: 1, kg: 1000, ml: 1, l: 1000 };

  // Activities. MET values from the Compendium of Physical Activities (approximate).
  FT.ACTIVITIES = {
    badminton: { label: 'Badminton', cat: 'badminton', met: { light: 4.5, moderate: 5.5, vigorous: 7.0 } },
    strength: { label: 'Core / Strength', cat: 'strength', met: { light: 3.5, moderate: 5.0, vigorous: 6.0 } },
    core: { label: 'Core training', cat: 'strength', met: { light: 2.8, moderate: 3.8, vigorous: 8.0 } },
    walking: { label: 'Walking', cat: 'cardio', met: { light: 2.8, moderate: 3.5, vigorous: 5.0 } },
    jogging: { label: 'Jogging', cat: 'cardio', met: { light: 6.0, moderate: 7.0, vigorous: 8.0 } },
    running: { label: 'Running', cat: 'cardio', met: { light: 8.3, moderate: 9.8, vigorous: 11.5 } },
    cycling: { label: 'Cycling', cat: 'cardio', met: { light: 4.0, moderate: 6.8, vigorous: 10.0 } },
    mobility: { label: 'Mobility', cat: 'recovery', met: { light: 2.0, moderate: 2.5, vigorous: 3.0 } },
    stretching: { label: 'Stretching', cat: 'recovery', met: { light: 2.0, moderate: 2.3, vigorous: 2.8 } },
    recovery: { label: 'Recovery', cat: 'recovery', met: { light: 1.5, moderate: 2.0, vigorous: 2.5 } }
  };

  FT.CORE_EXERCISES = [
    ['Plank', 'time'], ['Side plank', 'time'], ['Dead bug', 'reps'], ['Reverse crunch', 'reps'],
    ['Bicycle crunch', 'reps'], ['Bird dog', 'reps'], ['Pallof press', 'reps'], ['Russian twist', 'reps'],
    ['Leg raise', 'reps'], ['Mountain climber', 'time']
  ];
  FT.STRENGTH_EXERCISES = [
    ['Squat', 'Legs'], ['Romanian deadlift', 'Posterior chain'], ['Lunge', 'Legs'], ['Bulgarian split squat', 'Legs'],
    ['Push-up', 'Chest'], ['Bench press', 'Chest'], ['Dumbbell row', 'Back'], ['Pull-up', 'Back'],
    ['Overhead press', 'Shoulders'], ['Calf raise', 'Calves'], ['Glute bridge', 'Glutes'], ['Farmer carry', 'Grip / core']
  ];
  FT.MUSCLE_GROUPS = ['Core', 'Legs', 'Glutes', 'Posterior chain', 'Chest', 'Back', 'Shoulders', 'Arms', 'Calves', 'Grip / core', 'Full body'];

  /* Food library: nutrition per 100 g (or 100 ml for liquids). Approximate values
     compiled from common food composition tables (USDA FoodData Central, IFCT 2017);
     cooked dishes vary widely with recipe and oil. All marked "estimated". */
  const F = (id, name, cat, state, n, units, aliases = [], extra = {}) => ({
    id, name, cat, state, basis: '100g',
    kcal: n[0], p: n[1], c: n[2], f: n[3], fib: n[4] ?? null, sat: n[5] ?? null,
    sug: n[6] ?? null, addSug: n[7] ?? null, na: n[8] ?? null,
    units, aliases, brand: '', prep: '', source: 'Library estimate', verified: false, ...extra
  });
  //            kcal   p     c     f    fib   sat   sug  addSug  na(mg)
  FT.seedFoods = () => [
    F('rice-white-cooked', 'White rice, cooked', 'Grains', 'cooked', [130, 2.7, 28.2, 0.3, 0.4, 0.1, 0.1, 0, 1], { cup: 160, serving: 150, ladle: 90 }, ['rice', 'boiled rice', 'steamed rice']),
    F('rice-white-raw', 'White rice, raw', 'Grains', 'raw', [360, 6.8, 79, 0.6, 1.3, 0.2, 0.1, 0, 5], { cup: 185, tbsp: 12 }, ['raw rice']),
    F('rice-samba-cooked', 'Seeraga samba rice, cooked', 'Grains', 'cooked', [125, 2.6, 27.5, 0.3, 0.6, 0.1, 0.1, 0, 1], { cup: 160, serving: 150 }, ['seeraga samba', 'jeeraga samba', 'samba rice']),
    F('rice-brown-cooked', 'Brown rice, cooked', 'Grains', 'cooked', [123, 2.7, 25.6, 1.0, 1.6, 0.2, 0.2, 0, 4], { cup: 195, serving: 150 }, ['brown rice']),
    F('idli', 'Idli', 'South Indian', 'cooked', [132, 4.5, 27, 0.4, 1.5, 0.1, 0.3, 0, 260], { piece: 45 }, ['idly', 'idlis']),
    F('dosa', 'Dosa, plain', 'South Indian', 'cooked', [175, 4, 28, 5, 1.2, 1.0, 0.5, 0, 300], { piece: 85 }, ['dosai', 'dosas', 'plain dosa']),
    F('masala-dosa', 'Masala dosa', 'South Indian', 'cooked', [190, 3.8, 27, 7.5, 2.0, 1.5, 1.0, 0, 340], { piece: 180 }, ['masala dosai']),
    F('chapati', 'Chapati (whole wheat)', 'Grains', 'cooked', [297, 9.8, 46, 7.5, 4.9, 1.2, 0.5, 0, 360], { piece: 40 }, ['roti', 'chapathi', 'phulka', 'chapatis']),
    F('pongal', 'Ven pongal', 'South Indian', 'cooked', [155, 4.5, 20, 6, 1.5, 3.0, 0.3, 0, 280], { cup: 200, serving: 200 }, ['ven pongal', 'khara pongal']),
    F('upma', 'Upma (rava)', 'South Indian', 'cooked', [140, 3.5, 20, 5, 1.8, 1.2, 0.8, 0, 300], { cup: 200, serving: 200 }, ['rava upma']),
    F('sambar', 'Sambar', 'South Indian', 'cooked', [65, 3, 8, 2.2, 2.2, 0.4, 2.0, 0, 320], { cup: 240, ladle: 150, serving: 150 }, ['sambhar']),
    F('rasam', 'Rasam', 'South Indian', 'cooked', [30, 1, 4, 1, 0.6, 0.2, 1.2, 0, 350], { cup: 240, ladle: 150, glass: 200 }, []),
    F('dal-cooked', 'Dal (toor), cooked with tadka', 'Legumes', 'cooked', [116, 6.8, 17, 2.5, 4.0, 0.8, 0.8, 0, 240], { cup: 200, ladle: 150, serving: 150 }, ['dal', 'dhal', 'paruppu', 'toor dal']),
    F('dal-raw', 'Toor dal, raw', 'Legumes', 'raw', [343, 22, 62, 1.5, 15, 0.3, 3, 0, 17], { cup: 200, tbsp: 12 }, ['raw dal']),
    F('poriyal', 'Vegetable poriyal', 'South Indian', 'cooked', [90, 2.5, 9, 5, 3.5, 2.5, 3, 0, 220], { cup: 150, serving: 100 }, ['poriyal', 'thoran', 'vegetable stir fry']),
    F('curd', 'Curd (whole milk)', 'Dairy', 'n/a', [61, 3.5, 4.7, 3.3, 0, 2.1, 4.7, 0, 46], { cup: 245, tbsp: 15, serving: 100 }, ['yogurt', 'yoghurt', 'dahi', 'thayir']),
    F('paneer', 'Paneer', 'Dairy', 'n/a', [265, 18, 1.2, 21, 0, 13, 1.2, 0, 18], { cup: 130, piece: 15, serving: 100 }, ['cottage cheese']),
    F('chicken-breast-cooked', 'Chicken breast, cooked', 'Meat & fish', 'cooked', [165, 31, 0, 3.6, 0, 1.0, 0, 0, 74], { piece: 120, serving: 100 }, ['chicken', 'grilled chicken', 'chicken breast']),
    F('chicken-breast-raw', 'Chicken breast, raw', 'Meat & fish', 'raw', [120, 22.5, 0, 2.6, 0, 0.6, 0, 0, 45], { piece: 170, serving: 100 }, ['raw chicken']),
    F('chicken-curry', 'Chicken curry', 'Meat & fish', 'cooked', [150, 14, 4, 8.5, 0.8, 2.3, 1.5, 0, 380], { cup: 240, ladle: 150, serving: 150 }, ['chicken gravy']),
    F('fish-cooked', 'Fish, cooked (seer/rohu)', 'Meat & fish', 'cooked', [140, 24, 0, 4.5, 0, 1.2, 0, 0, 80], { piece: 100, serving: 100 }, ['fish', 'grilled fish', 'fish fry']),
    F('fish-curry', 'Fish curry', 'Meat & fish', 'cooked', [125, 13, 4, 6.5, 0.8, 2.5, 1.5, 0, 360], { cup: 240, ladle: 150, serving: 150 }, ['meen kuzhambu', 'fish kulambu']),
    F('egg-whole', 'Egg, whole', 'Eggs', 'cooked', [143, 12.6, 0.7, 9.5, 0, 3.1, 0.4, 0, 142], { piece: 50 }, ['egg', 'eggs', 'boiled egg', 'whole egg']),
    F('egg-white', 'Egg white', 'Eggs', 'cooked', [52, 10.9, 0.7, 0.2, 0, 0, 0.7, 0, 166], { piece: 33 }, ['egg whites']),
    F('milk-whole', 'Milk, whole', 'Dairy', 'n/a', [61, 3.2, 4.8, 3.3, 0, 1.9, 5.0, 0, 43], { cup: 245, glass: 250, tbsp: 15 }, ['milk', 'whole milk'], { liquid: true }),
    F('milk-toned', 'Milk, toned', 'Dairy', 'n/a', [58, 3.1, 4.7, 3.0, 0, 1.8, 4.7, 0, 44], { cup: 245, glass: 250 }, ['toned milk'], { liquid: true }),
    F('muesli', 'Muesli, unsweetened', 'Cereals', 'raw', [375, 10, 66, 6, 9, 1.0, 15, 0, 20], { tbsp: 10, cup: 85, serving: 40 }, ['museli']),
    F('oats', 'Oats, rolled (dry)', 'Cereals', 'raw', [389, 16.9, 66, 6.9, 10.6, 1.2, 1, 0, 2], { tbsp: 8, cup: 80, serving: 40 }, ['oatmeal', 'rolled oats']),
    F('almonds', 'Almonds', 'Nuts & seeds', 'raw', [579, 21, 22, 50, 12.5, 3.8, 4.4, 0, 1], { piece: 1.2, tbsp: 9 }, ['almond', 'badam']),
    F('cashews', 'Cashews', 'Nuts & seeds', 'raw', [553, 18, 30, 44, 3.3, 7.8, 5.9, 0, 12], { piece: 1.6, tbsp: 9 }, ['cashew', 'kaju', 'cashew nut', 'cashew nuts']),
    F('walnuts', 'Walnuts', 'Nuts & seeds', 'raw', [654, 15, 14, 65, 6.7, 6.1, 2.6, 0, 2], { piece: 4, tbsp: 8 }, ['walnut', 'akhrot']),
    F('pumpkin-seeds', 'Pumpkin seeds', 'Nuts & seeds', 'raw', [559, 30, 11, 49, 6, 8.7, 1.4, 0, 7], { tbsp: 10 }, ['pepitas', 'pumpkin seed']),
    F('peanuts', 'Peanuts, roasted', 'Nuts & seeds', 'raw', [585, 24, 21, 50, 8, 6.9, 4.2, 0, 6], { tbsp: 9, piece: 0.7 }, ['peanut', 'groundnut', 'groundnuts']),
    F('raisins', 'Raisins', 'Dried fruit', 'raw', [299, 3.1, 79, 0.5, 3.7, 0.1, 59, 0, 11], { tbsp: 9, piece: 0.5 }, ['raisin', 'kishmish', 'dry grapes']),
    F('dates', 'Dates', 'Dried fruit', 'raw', [282, 2.5, 75, 0.4, 8, 0, 63, 0, 2], { piece: 8 }, ['date', 'khajur', 'pericham pazham']),
    F('fig-dried', 'Fig, dried', 'Dried fruit', 'raw', [249, 3.3, 64, 0.9, 9.8, 0.1, 48, 0, 10], { piece: 8.4 }, ['fig', 'figs', 'dried fig', 'anjeer', 'anjir']),
    F('honey', 'Honey', 'Sweeteners', 'n/a', [304, 0.3, 82, 0, 0.2, 0, 82, 82, 4], { tbsp: 21, tsp: 7 }, []),
    F('sugar', 'Sugar', 'Sweeteners', 'n/a', [387, 0, 100, 0, 0, 0, 100, 100, 1], { tbsp: 12.5, tsp: 4.2 }, ['white sugar']),
    F('jaggery', 'Jaggery', 'Sweeteners', 'n/a', [383, 0.4, 98, 0.1, 0, 0, 85, 85, 30], { tbsp: 15, tsp: 5, piece: 10 }, ['vellam', 'gur']),
    F('banana', 'Banana', 'Fruit', 'raw', [89, 1.1, 23, 0.3, 2.6, 0.1, 12, 0, 1], { piece: 118 }, ['bananas', 'banana medium']),
    F('apple', 'Apple', 'Fruit', 'raw', [52, 0.3, 14, 0.2, 2.4, 0, 10, 0, 1], { piece: 182 }, ['apples']),
    F('orange', 'Orange', 'Fruit', 'raw', [47, 0.9, 12, 0.1, 2.4, 0, 9.4, 0, 0], { piece: 130 }, ['oranges']),
    F('papaya', 'Papaya', 'Fruit', 'raw', [43, 0.5, 11, 0.3, 1.7, 0.1, 7.8, 0, 8], { cup: 145, piece: 150 }, []),
    F('guava', 'Guava', 'Fruit', 'raw', [68, 2.6, 14, 1, 5.4, 0.3, 8.9, 0, 2], { piece: 100 }, ['koyya']),
    F('pomegranate', 'Pomegranate seeds', 'Fruit', 'raw', [83, 1.7, 19, 1.2, 4, 0.1, 13.7, 0, 3], { cup: 174 }, ['pomegranate']),
    F('coconut-water', 'Coconut water', 'Beverages', 'n/a', [19, 0.7, 3.7, 0.2, 1.1, 0.2, 2.6, 0, 105], { glass: 240, cup: 240 }, ['tender coconut', 'elaneer'], { liquid: true }),
    F('buttermilk', 'Buttermilk (Indian, spiced)', 'Beverages', 'n/a', [25, 1.5, 2.5, 0.9, 0, 0.6, 2.5, 0, 180], { glass: 200, cup: 240 }, ['chaas', 'moru', 'mor'], { liquid: true }),
    F('greek-yoghurt', 'Greek yoghurt, plain low-fat', 'Dairy', 'n/a', [73, 10, 3.9, 1.9, 0, 1.2, 3.6, 0, 34], { cup: 200, tbsp: 15, serving: 150 }, ['greek yogurt', 'hung curd']),
    F('whey', 'Whey protein powder', 'Supplements', 'n/a', [400, 78, 8, 6, 0, 3, 5, 2, 300], { scoop: 30 }, ['whey', 'protein powder', 'protein shake'], { prep: 'Check your brand label' }),
    F('tea-milk', 'Tea with milk & sugar', 'Beverages', 'n/a', [40, 1, 6, 1.3, 0, 0.8, 6, 4, 15], { cup: 150, glass: 200 }, ['tea', 'chai'], { liquid: true }),
    F('coffee-filter', 'Filter coffee with milk & sugar', 'Beverages', 'n/a', [45, 1.5, 6.5, 1.5, 0, 0.9, 6.5, 4, 20], { cup: 150 }, ['coffee', 'filter coffee', 'kaapi'], { liquid: true }),
    F('coffee-black', 'Black coffee / tea, no sugar', 'Beverages', 'n/a', [2, 0.1, 0, 0, 0, 0, 0, 0, 2], { cup: 240 }, ['black coffee', 'black tea', 'green tea'], { liquid: true }),
    F('ghee', 'Ghee', 'Fats & oils', 'n/a', [900, 0, 0, 100, 0, 62, 0, 0, 0], { tbsp: 13, tsp: 4.5 }, ['clarified butter', 'nei']),
    F('oil', 'Cooking oil (sunflower/groundnut)', 'Fats & oils', 'n/a', [884, 0, 0, 100, 0, 11, 0, 0, 0], { tbsp: 14, tsp: 4.5 }, ['oil', 'sunflower oil', 'groundnut oil']),
    F('coconut-oil', 'Coconut oil', 'Fats & oils', 'n/a', [862, 0, 0, 100, 0, 87, 0, 0, 0], { tbsp: 14, tsp: 4.5 }, []),
    F('coconut-chutney', 'Coconut chutney', 'South Indian', 'cooked', [190, 2.5, 7, 17, 4.5, 14, 2.5, 0, 260], { tbsp: 20, cup: 240, serving: 50 }, ['chutney', 'thengai chutney']),
    F('tomato-chutney', 'Tomato chutney', 'South Indian', 'cooked', [95, 1.5, 9, 6, 1.8, 0.8, 5, 0, 320], { tbsp: 20, serving: 50 }, ['thakkali chutney']),
    F('vada', 'Medu vada', 'South Indian', 'cooked', [300, 9, 30, 16, 5, 2.5, 1, 0, 400], { piece: 50 }, ['vadai', 'medu vadai', 'uzhunthu vadai']),
    F('appam', 'Appam', 'South Indian', 'cooked', [140, 2.5, 28, 2, 0.8, 1.5, 3, 2, 180], { piece: 60 }, ['aappam']),
    F('puttu', 'Puttu (rice)', 'South Indian', 'cooked', [170, 3, 33, 2.5, 2, 2, 0.5, 0, 150], { cup: 120, piece: 100 }, []),
    F('ragi-mudde', 'Ragi ball / kali', 'South Indian', 'cooked', [115, 2.5, 25, 0.5, 3.5, 0.1, 0.3, 0, 5], { piece: 150 }, ['ragi', 'ragi kali', 'ragi mudde', 'kezhvaragu']),
    F('curd-rice', 'Curd rice', 'South Indian', 'cooked', [115, 3.3, 17, 3.5, 0.5, 2.0, 2, 0, 230], { cup: 220, serving: 200 }, ['thayir sadam', 'thayir saadham']),
    F('lemon-rice', 'Lemon rice', 'South Indian', 'cooked', [165, 3, 27, 5, 1, 0.8, 0.3, 0, 300], { cup: 180, serving: 200 }, ['chitranna', 'elumichai sadam']),
    F('poha', 'Poha', 'Grains', 'cooked', [130, 2.6, 23, 3, 1.5, 0.5, 1.5, 0, 260], { cup: 160, serving: 180 }, ['aval', 'avalakki']),
    F('sprouts', 'Moong sprouts', 'Legumes', 'raw', [30, 3, 6, 0.2, 1.8, 0, 4, 0, 6], { cup: 104 }, ['sprouted moong', 'sprouts salad']),
    F('chana-cooked', 'Chickpeas (chana), cooked', 'Legumes', 'cooked', [164, 8.9, 27, 2.6, 7.6, 0.3, 4.8, 0, 7], { cup: 164, ladle: 120 }, ['chana', 'chickpeas', 'sundal', 'kondakadalai']),
    F('rajma-cooked', 'Kidney beans (rajma), cooked', 'Legumes', 'cooked', [127, 8.7, 22.8, 0.5, 6.4, 0.1, 0.3, 0, 2], { cup: 177 }, ['rajma', 'kidney beans']),
    F('soya-chunks', 'Soya chunks, dry', 'Legumes', 'raw', [345, 52, 33, 0.5, 13, 0.1, 0, 0, 2], { cup: 50, serving: 30 }, ['soya', 'meal maker', 'soy chunks']),
    F('tofu', 'Tofu, firm', 'Legumes', 'raw', [144, 17, 3, 8.7, 2.3, 1.3, 0.6, 0, 14], { piece: 85, serving: 100 }, []),
    F('potato-boiled', 'Potato, boiled', 'Vegetables', 'cooked', [87, 1.9, 20, 0.1, 1.8, 0, 0.9, 0, 4], { piece: 150, cup: 156 }, ['potato', 'aloo']),
    F('sweet-potato', 'Sweet potato, boiled', 'Vegetables', 'cooked', [76, 1.4, 17.7, 0.1, 2.5, 0, 5.7, 0, 27], { piece: 130, cup: 200 }, ['sakkaravalli kizhangu']),
    F('salad', 'Mixed vegetable salad', 'Vegetables', 'raw', [25, 1.2, 4.5, 0.2, 2, 0, 2.5, 0, 25], { cup: 100, serving: 150 }, ['salad', 'cucumber', 'veg salad']),
    F('bread-brown', 'Bread, whole wheat', 'Grains', 'n/a', [252, 12.5, 43, 3.5, 6, 0.7, 5.6, 4, 450], { slice: 32 }, ['bread', 'brown bread', 'wheat bread']),
    F('peanut-butter', 'Peanut butter', 'Nuts & seeds', 'n/a', [588, 25, 20, 50, 6, 10, 9, 4, 430], { tbsp: 16, tsp: 5 }, ['pb']),
    F('dark-chocolate', 'Dark chocolate 70%', 'Snacks', 'n/a', [598, 7.8, 46, 43, 11, 24, 24, 24, 20], { piece: 10 }, ['chocolate']),
    F('electrolyte', 'Electrolyte drink (ORS)', 'Beverages', 'n/a', [20, 0, 5, 0, 0, 0, 2.5, 2.5, 120], { glass: 250 }, ['ors', 'electral', 'electrolytes'], { liquid: true })
  ];

  /* The breakfast actually eaten on 2026-12-07 at 09:00, as supplied.
     Calories per item are as supplied. Item-level macros are estimates apportioned so
     that meal totals match the supplied totals: 934 kcal, 35 g protein, 124 g carbs,
     33 g fat, 14 g fibre. Sat fat, sugar and sodium were not supplied and stay unknown. */
  FT.seedBreakfast = () => {
    const rows = [
      // name, qty, unit, unitLabel, foodId, grams, kcal, p, c, f, fib
      ['Whole milk', 250, 'ml', 'ml', 'milk-whole', 250, 150, 8.5, 11.5, 7.9, 0],
      ['Muesli', 40, 'g', 'g (4 tbsp)', 'muesli', 40, 150, 5, 24, 2.0, 3.5],
      ['Almonds', 4, 'piece', 'pieces', 'almonds', 4.8, 28, 1.0, 1.0, 2.4, 0.6],
      ['Cashews', 4, 'piece', 'pieces', 'cashews', 6.4, 35, 1.2, 2, 2.8, 0.2],
      ['Walnut', 1, 'piece', 'whole', 'walnuts', 4, 26, 0.6, 0.5, 2.6, 0.3],
      ['Dried fig', 1, 'piece', 'piece', 'fig-dried', 8.4, 21, 0.3, 5, 0.1, 0.8],
      ['Pumpkin seeds', 1, 'tbsp', 'tbsp', 'pumpkin-seeds', 10, 56, 3.3, 1, 4.9, 0.6],
      ['Banana', 1, 'piece', 'medium', 'banana', 118, 105, 1.3, 24, 0.4, 3.1],
      ['Apple', 1, 'piece', 'medium', 'apple', 182, 95, 0.5, 22.9, 0.3, 4.1],
      ['Eggs', 2, 'piece', 'whole', 'egg-whole', 100, 144, 12.6, 0.8, 9.6, 0],
      ['Honey', 1, 'tbsp', 'tbsp', 'honey', 21, 64, 0.1, 17.3, 0, 0],
      ['Raisins', 2, 'tbsp', 'tbsp', 'raisins', 18, 60, 0.6, 14, 0, 0.8]
    ];
    return rows.map((r, i) => ({
      id: `seed-bf-20261207-${String(i + 1).padStart(2, '0')}`,
      date: '2026-12-07', time: '09:00', meal: 'breakfast',
      name: r[0], qty: r[1], unit: r[2], unitLabel: r[3], foodId: r[4], grams: r[5],
      kcal: r[6], p: r[7], c: r[8], f: r[9], fib: r[10],
      sat: null, sug: null, addSug: null, na: null,
      notes: 'Assumes whole milk, medium fruit, level tablespoons, unsweetened muesli, eggs cooked without oil.',
      source: 'Supplied by user (macros apportioned to supplied meal totals)',
      verified: false, createdAt: '2026-12-07T09:00:00+05:30'
    }));
  };

  /* Practical meal templates for the planner (estimated values per serving). */
  FT.seedTemplates = () => ([
    { id: 'tpl-idli-sambar', name: 'Idli (4) + sambar + egg whites (3)', meal: 'breakfast', kcal: 455, p: 25, c: 74, f: 6, items: [['idli', 4, 'piece'], ['sambar', 1, 'ladle'], ['egg-white', 3, 'piece']] },
    { id: 'tpl-dosa-chicken', name: 'Dosa (2) + chutney + 2 eggs', meal: 'breakfast', kcal: 535, p: 23, c: 54, f: 26, items: [['dosa', 2, 'piece'], ['coconut-chutney', 2, 'tbsp'], ['egg-whole', 2, 'piece']] },
    { id: 'tpl-pongal-curd', name: 'Pongal + Greek yoghurt + fruit', meal: 'breakfast', kcal: 520, p: 26, c: 72, f: 15, items: [['pongal', 1, 'cup'], ['greek-yoghurt', 150, 'g'], ['papaya', 1, 'cup']] },
    { id: 'tpl-samba-chicken', name: 'Samba rice + chicken curry + poriyal + curd', meal: 'lunch', kcal: 680, p: 44, c: 74, f: 21, items: [['rice-samba-cooked', 1.25, 'cup'], ['chicken-curry', 1, 'ladle'], ['poriyal', 1, 'serving'], ['curd', 100, 'g']] },
    { id: 'tpl-rice-fish', name: 'Rice + fish curry + rasam + poriyal', meal: 'lunch', kcal: 610, p: 34, c: 80, f: 16, items: [['rice-white-cooked', 1.25, 'cup'], ['fish-curry', 1, 'ladle'], ['rasam', 1, 'ladle'], ['poriyal', 1, 'serving']] },
    { id: 'tpl-dal-paneer', name: 'Chapati (3) + dal + paneer (75 g) + salad', meal: 'dinner', kcal: 675, p: 36, c: 77, f: 26, items: [['chapati', 3, 'piece'], ['dal-cooked', 1, 'ladle'], ['paneer', 75, 'g'], ['salad', 1, 'cup']] },
    { id: 'tpl-chicken-chapati', name: 'Chapati (2) + grilled chicken (150 g) + salad', meal: 'dinner', kcal: 520, p: 55, c: 42, f: 12, items: [['chapati', 2, 'piece'], ['chicken-breast-cooked', 150, 'g'], ['salad', 1, 'cup']] },
    { id: 'tpl-whey-banana', name: 'Whey in water + banana', meal: 'recovery', kcal: 225, p: 25, c: 30, f: 2, items: [['whey', 1, 'scoop'], ['banana', 1, 'piece']] },
    { id: 'tpl-pre-dates', name: 'Dates (2) + black coffee', meal: 'pre', kcal: 50, p: 0, c: 12, f: 0, items: [['dates', 2, 'piece'], ['coffee-black', 1, 'cup']] },
    { id: 'tpl-sundal', name: 'Chana sundal + buttermilk', meal: 'snack', kcal: 250, p: 13, c: 38, f: 5, items: [['chana-cooked', 0.8, 'cup'], ['buttermilk', 1, 'glass']] },
    { id: 'tpl-curd-fruit', name: 'Greek yoghurt + guava + almonds (8)', meal: 'snack', kcal: 245, p: 19, c: 22, f: 9, items: [['greek-yoghurt', 150, 'g'], ['guava', 1, 'piece'], ['almonds', 8, 'piece']] }
  ]);
})();
