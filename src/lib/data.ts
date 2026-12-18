export const COUNTRIES: Record<string, string> = {
  KG: '🇰🇬 Кыргызстан',
  KZ: '🇰🇿 Казахстан',
  RU: '🇷🇺 Россия',
  UZ: '🇺🇿 Узбекистан',
  BY: '🇧🇾 Беларусь',
  OTHER: '🌍 Другая страна',
};

export const TRANSLATIONS = {
  ru: {
    news: 'Новости',
    blogs: 'Блоги',
    problems: 'Задачи',
    contests: 'Контесты',
    status: 'Статус',
    rating: 'Рейтинг',
    friends: 'Друзья',
    profile: 'Профиль',
    modPanel: 'Модерация',
    login: 'Войти / Регистрация',
    logout: 'Выйти',
    searchUser: 'Найти участника по нику или учебному заведению...',
    allDifficulties: 'Любая сложность',
    allTags: 'Все темы',
    allStyles: 'Все стили',
    solveBtn: 'Решать',
    submitBtn: 'Отправить решение',
    runSampleBtn: 'Запустить на примерах',
    acMessage: '🎄 С Новым 2027 годом! Полное решение (Accepted)!',
    upcomingContest: 'Ближайший раунд',
    topUsers: 'Топ-5 участников',
  },
  en: {
    news: 'News',
    blogs: 'Blogs',
    problems: 'Problems',
    contests: 'Contests',
    status: 'Status',
    rating: 'Rating',
    friends: 'Friends',
    profile: 'Profile',
    modPanel: 'Moderation',
    login: 'Sign In / Sign Up',
    logout: 'Log Out',
    searchUser: 'Search user by handle or institution...',
    allDifficulties: 'All Difficulties',
    allTags: 'All Topics',
    allStyles: 'All Styles',
    solveBtn: 'Solve',
    submitBtn: 'Submit Solution',
    runSampleBtn: 'Run Samples',
    acMessage: '🎄 Happy New Year 2027! Accepted!',
    upcomingContest: 'Upcoming Round',
    topUsers: 'Top 5 Coders',
  },
};

// Расчет изменения рейтинга по системе Codeforces (Elo Seed)
export function calculateCodeforcesRatingChanges(standings: { userId: string; oldRating: number; rank: number }[]) {
  const n = standings.length;
  if (n === 0) return [];
  return standings.map((player) => {
    const startRating = player.oldRating === 0 ? 1400 : player.oldRating;
    let seed = 1;
    for (const opp of standings) {
      if (opp.userId === player.userId) continue;
      const oppRating = opp.oldRating === 0 ? 1400 : opp.oldRating;
      seed += 1 / (1 + Math.pow(10, (startRating - oppRating) / 400));
    }
    const geoMean = Math.sqrt(seed * player.rank);
    const delta = Math.round((seed - geoMean) * 28);
    const newRating = Math.max(100, startRating + delta);
    return { ...player, oldRating: startRating, newRating, delta };
  });
}

export const STARTER_PROBLEMS = [
  {
    id: 101,
    title: 'A+B с новогодним бонусом (ACMP Style)',
    difficulty: 800,
    style: 'classic',
    tags: ['math', 'implementation'],
    statement: 'Даны два целых числа A и B. Выведите их сумму. Если сумма равна 2027, выведите HAPPY 2027!.',
    samples: [
      { input: '2000 27', output: 'HAPPY 2027!' },
      { input: '10 25', output: '35' },
    ],
    hiddenTests: [
      { input: '2000 27', output: 'HAPPY 2027!' },
      { input: '10 25', output: '35' },
      { input: '-5 2032', output: 'HAPPY 2027!' },
    ],
    starterCode: {
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    long long a, b;\n    cin >> a >> b;\n    if (a + b == 2027) cout << "HAPPY 2027!";\n    else cout << a + b;\n    return 0;\n}',
      python: 'a, b = map(int, input().split())\nprint("HAPPY 2027!" if a + b == 2027 else a + b)\n',
    },
  },
  {
    id: 102,
    title: 'Сломанный бинарный поиск (Debug Style)',
    difficulty: 1100,
    style: 'debug',
    tags: ['binary search', 'debugging'],
    statement: 'В коде справа допущена ошибка зацикливания бинарного поиска. Исправьте её, чтобы находить индекс числа X в отсортированном массиве (или -1).',
    samples: [
      { input: '5 7\n1 3 5 7 9', output: '3' },
      { input: '4 6\n2 4 8 10', output: '-1' },
    ],
    hiddenTests: [
      { input: '5 7\n1 3 5 7 9', output: '3' },
      { input: '4 6\n2 4 8 10', output: '-1' },
    ],
    starterCode: {
      cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n, x; cin >> n >> x;\n    vector<int> a(n);\n    for(int i=0; i<n; i++) cin >> a[i];\n    int l = 0, r = n - 1;\n    while (l < r) {\n        int mid = (l + r) / 2;\n        if (a[mid] < x) l = mid; // ИСПРАВЬТЕ БАГ\n        else r = mid;\n    }\n    cout << (a[l] == x ? l : -1);\n}',
      python: 'n, x = map(int, input().split())\na = list(map(int, input().split()))\nl, r = 0, n - 1\nwhile l < r:\n    mid = (l + r) // 2\n    if a[mid] < x:\n        l = mid # ИСПРАВЬТЕ БАГ\n    else:\n        r = mid\nprint(l if a[l] == x else -1)',
    },
  },
];
