export type Language = 'ru' | 'en' | 'tg';

export const LANGUAGES: { code: Language; label: string; nativeName: string }[] = [
  { code: 'ru', label: 'RU', nativeName: 'Русский' },
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'tg', label: 'TJ', nativeName: 'Тоҷикӣ' },
];

export interface TranslationDictionary {
  brand: string;
  tagline: string;
  nav: {
    home: string;
    quest: string;
    training: string;
    arena: string;
    rankings: string;
    friends: string;
    profile: string;
    signOut: string;
  };
  common: {
    loading: string;
    loadMore: string;
    save: string;
    cancel: string;
    confirm: string;
    close: string;
    retry: string;
    search: string;
    verified: string;
    manual: string;
    unverified: string;
    offlineBanner: string;
    installApp: string;
    installIOS: string;
    iosInstallTitle: string;
    iosInstallSteps: string;
    noDataYet: string;
    onlineAthletes: string;
    secondsShort: string;
    repsShort: string;
    back: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    realCompetitionNote: string;
    continueWithGoogle: string;
    orEmail: string;
    signIn: string;
    register: string;
    forgotPassword: string;
    emailLabel: string;
    passwordLabel: string;
    displayNameLabel: string;
    sendResetLink: string;
    resetSent: string;
    backToSignIn: string;
    verifyEmailTitle: string;
    verifyEmailBody: string;
    resendVerification: string;
    verificationSent: string;
    refreshStatus: string;
    emailAuthDisabledHint: string;
    showPassword: string;
    hidePassword: string;
    signInWithEmail: string;
    completeProfileTitle: string;
    completeProfileSubtitle: string;
    usernameLabel: string;
    usernameHint: string;
    usernameTaken: string;
    usernameInvalid: string;
    ageGroupLabel: string;
    ageAdult: string;
    ageYouth: string;
    youthSafetyNote: string;
    createProfileBtn: string;
    errors: {
      generic: string;
      invalidCredentials: string;
      invalidEmail: string;
      emailInUse: string;
      weakPassword: string;
      tooManyRequests: string;
      networkFailed: string;
      popupBlocked: string;
    };
  };
  exercises: {
    pushups: { name: string; unit: string; shortCue: string; instructions: string[] };
    squats: { name: string; unit: string; shortCue: string; instructions: string[] };
    situps: { name: string; unit: string; shortCue: string; instructions: string[] };
    planks: { name: string; unit: string; shortCue: string; instructions: string[] };
    pullups: { name: string; unit: string; shortCue: string; instructions: string[] };
  };
  leagues: {
    Bronze: string;
    Silver: string;
    Gold: string;
    Platinum: string;
    Diamond: string;
    Master: string;
    Legend: string;
  };
  home: {
    athleteOverview: string;
    greetingPrefix: string;
    greetingSub: string;
    winterSeasonLabel: string;
    daysStreak: string;
    bestRecord: string;
    duelSection: string;
    duelTitle: string;
    duelSubtitle: string;
    findOpponentBtn: string;
    allModes: string;
    questSection: string;
    stageLabel: string;
    toQuestBtn: string;
    intoActionBtn: string;
    trainingSection: string;
    xpPerRep: string;
    xpPerSec: string;
    totalWord: string;
    currentLeague: string;
    ratingPoints: string;
    verifiedReps: string;
    trainingSessions: string;
    winLossRecord: string;
    weeklyProgress: string;
    toNextLeague: string;
    maxLeagueReached: string;
    startTrainingCta: string;
    enterArenaCta: string;
    recentMatches: string;
    noMatchesYet: string;
    upcomingChallenges: string;
    recentAchievements: string;
    noAchievementsYet: string;
    friendActivity: string;
    noFriendActivity: string;
    privacyLimited: string;
    achievements: {
      firstSession: string;
      fiftyVerified: string;
      firstMatchWin: string;
      silverPromotion: string;
    };
  };
  quest: {
    title: string;
    levelShort: string;
    xpLabel: string;
    leagueLabel: string;
    streakLabel: string;
    checkpointLabel: string;
    startStageBtn: string;
    completedBadge: string;
    lockedBadge: string;
    verifiedProgressHint: string;
    zones: {
      meadow: string;
      forest: string;
    };
    stages: Record<number, { title: string; subtitle: string }>;
  };
  training: {
    title: string;
    subtitle: string;
    cameraMode: string;
    manualMode: string;
    manualNotice: string;
    instructionsTitle: string;
    demoTitle: string;
    startWorkout: string;
    startCamera: string;
    requestingCamera: string;
    cameraReady: string;
    flipCamera: string;
    cameraPermissionHelp: string;
    activeWorkoutBadge: string;
    workoutModeLabel: string;
    modes: {
      standard: { name: string; desc: string };
      timed_sprint: { name: string; desc: string };
      endurance: { name: string; desc: string };
      form_accuracy: { name: string; desc: string };
    };
    pause: string;
    resume: string;
    finishSave: string;
    reset: string;
    repsCounter: string;
    holdSeconds: string;
    sessionTimer: string;
    formQuality: string;
    earnedXpBanner: string;
    levelUpBanner: string;
    accuracyDisclaimer: string;
    cameraPrivacyNote: string;
    cameraErrorPermission: string;
    cameraErrorNoDevice: string;
    cameraErrorBusy: string;
    cameraErrorInsecure: string;
    retryCamera: string;
    exitFullscreen: string;
    feedback: {
      standInFrame: string;
      positionSide: string;
      goodDepth: string;
      goLower: string;
      extendArms: string;
      holdStraight: string;
      keepTorsoUp: string;
      chinOverBar: string;
      curlHigher: string;
      repCounted: string;
      holdPhoneStill: string;
      initializingModel: string;
    };
    antiCheatStable: string;
    antiCheatLocked: string;
    manualForm: {
      repsLabel: string;
      durationLabel: string;
      notesLabel: string;
      logManualBtn: string;
    };
    summary: {
      title: string;
      verifiedBadge: string;
      manualBadge: string;
      savedSuccess: string;
      startAnother: string;
      aiChecking: string;
      aiApproved: string;
      aiRejected: string;
      aiRejectedNote: string;
      aiUnavailable: string;
      aiFormLabel: string;
      aiRepsLabel: string;
      aiTiltEventsLabel: string;
    };
  };
  arena: {
    title: string;
    subtitle: string;
    architectureNote: string;
    selectExercise: string;
    selectFormat: string;
    formats: {
      sprint_60: string;
      endurance_120: string;
      target_30: string;
    };
    findOpponent: string;
    quickMatch: string;
    inviteFriend: string;
    pendingInvites: string;
    noPendingInvites: string;
    acceptInvite: string;
    rejectInvite: string;
    searchingTitle: string;
    searchingDesc: string;
    noBotsNotice: string;
    cancelSearch: string;
    waitingRoomTitle: string;
    confirmReady: string;
    waitingForOpponentReady: string;
    readyConfirmed: string;
    countdownTitle: string;
    liveMatchTitle: string;
    youLabel: string;
    opponentLabel: string;
    timeRemaining: string;
    forfeitBtn: string;
    opponentReconnecting: string;
    reconnectingNotice: string;
    useCameraVerify: string;
    resultsTitle: string;
    victory: string;
    defeat: string;
    draw: string;
    ratingChange: string;
    serverVerifiedLabel: string;
    backToArena: string;
    sendInviteToFriend: string;
    inviteSent: string;
    noFriendsToInvite: string;
    validationWarning: string;
    duelsTab: string;
    tournamentsTab: string;
    eventsTab: string;
    randomMode: string;
    soloWarmup: string;
    recentDuels: string;
    noRecentDuels: string;
    recordLabel: string;
    eloLabel: string;
    chooseModeTitle: string;
    duelModesTitle: string;
    soloModesTitle: string;
    variationsTitle: string;
    formatDescs: {
      sprint_60: string;
      endurance_120: string;
      target_30: string;
    };
    inviteWaitingTitle: string;
    inviteWaitingBody: string;
    cancelInviteBtn: string;
    findAnotherPlayer: string;
    inviteRejectedTitle: string;
    inviteExpiredTitle: string;
    matchCancelledTitle: string;
    noRatingChangeNote: string;
    incomingDuelToast: string;
  };
  rankings: {
    title: string;
    subtitle: string;
    rankTab: string;
    repsTab: string;
    guildsTab: string;
    globalTab: string;
    friendsTab: string;
    weeklyTab: string;
    teamsTab: string;
    levelChip: string;
    levelColLabel: string;
    todayTag: string;
    youLabel: string;
    noRepsToday: string;
    levelPrefix: string;
    friendsOnly: string;
    rankCol: string;
    athleteCol: string;
    leagueCol: string;
    ratingCol: string;
    recordCol: string;
    weeklyRepsCol: string;
    emptyLeaderboard: string;
    leagueLadderTitle: string;
    eloStarterHint: string;
    manageTeamsCta: string;
  };
  friends: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    sendRequest: string;
    requestSent: string;
    alreadyFriends: string;
    incomingRequests: string;
    noIncomingRequests: string;
    accept: string;
    reject: string;
    friendsList: string;
    noFriendsYet: string;
    challengeFriend: string;
    removeFriend: string;
    blockUser: string;
    reportUser: string;
    reportReason: string;
    reportDetails: string;
    submitReport: string;
    reportSubmitted: string;
    teamsSection: string;
    createTeam: string;
    teamName: string;
    teamTag: string;
    teamDescription: string;
    openTeam: string;
    joinTeam: string;
    leaveTeam: string;
    membersCount: string;
    teamStatsTitle: string;
    noTeamsYet: string;
    challengesSection: string;
    safeCapLabel: string;
    completedLabel: string;
    communityTotalLabel: string;
    youthRestrictionNote: string;
    tabFriends: string;
    tabFind: string;
    tabRequests: string;
    tabTeams: string;
    outgoingRequests: string;
    cancelRequest: string;
    suggestedTitle: string;
    copiedLabel: string;
    copyUsername: string;
    friendAcceptedTitle: string;
  };
  profile: {
    title: string;
    memberSince: string;
    signedInStatus: string;
    levelTitle: string;
    xpToNextLevel: string;
    statsSection: string;
    totalRepsStat: string;
    sessionsStat: string;
    stagesClearedStat: string;
    bestStreakStat: string;
    daysUnit: string;
    allTimeRepsSection: string;
    arenaSection: string;
    winsStat: string;
    drawsStat: string;
    lossesStat: string;
    disciplineRanksSection: string;
    placementsSection: string;
    firstPlace: string;
    top3: string;
    top10: string;
    top50: string;
    placementsHint: string;
    athleteSection: string;
    guildRow: string;
    noGuild: string;
    friendsRow: string;
    settingsSection: string;
    soundEffects: string;
    winterThemeSetting: string;
    themeSetting: string;
    themeSavedPerAccount: string;
    themes: Record<'winter' | 'sakura' | 'sunset' | 'light' | 'classic', { name: string; desc: string; badge: string }>;
    dailyReminder: string;
    everyDayAt: string;
    dailyGoalReps: string;
    accountSection: string;
    accountsTitle: string;
    accountsSub: string;
    switchAccountBtn: string;
    addAccountBtn: string;
    removeAccountBtn: string;
    activeAccountBadge: string;
    noSavedAccounts: string;
    switchHintEmail: string;
    switchHintGoogle: string;
    providerGoogle: string;
    providerEmail: string;
    signOutSub: string;
    deleteAccount: string;
    deleteAccountSub: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteReauthError: string;
    privacySettings: string;
    profileVisibility: string;
    activityVisibility: string;
    visibilityOptions: {
      public: string;
      friends: string;
      private: string;
    };
    languageSetting: string;
    saveSettings: string;
    settingsSaved: string;
    trainingHistory: string;
    competitionHistory: string;
    noTrainingHistory: string;
    noMatchHistory: string;
    notificationsTitle: string;
    markAllRead: string;
    noNotifications: string;
    safetyNotice: string;
  };
  offline: {
    badgeOffline: string;
    notSyncedStatus: string;
    pendingSyncBadge: string;
    pendingSyncCount: string;
    syncingNow: string;
    syncComplete: string;
    entryCardTitle: string;
    transparentNotice: string;
    enterCachedBtn: string;
    cachedAccountHint: string;
    continueGuestBtn: string;
    guestHint: string;
    exitOfflineBtn: string;
    onlineActionRequiresNet: string;
    arenaOfflineTitle: string;
    arenaOfflineBody: string;
    rankingsOfflineNotice: string;
    guestLabel: string;
  };
  catalog: {
    variationsTitle: string;
    programsTitle: string;
    analyticsTitle: string;
    analyticsDesc: string;
    chartsTitle: string;
    unlockedLabel: string;
    freeBadge: string;
    items: {
      diamond_pushups: { name: string; desc: string };
      decline_pushups: { name: string; desc: string };
      program_4wk_foundation: { name: string; desc: string };
      program_6wk_calisthenics: { name: string; desc: string };
      program_8wk_legend: { name: string; desc: string };
    };
  };
  levels: {
    tiers: {
      novice: string;
      contender: string;
      vanguard: string;
      titan: string;
      champion: string;
      legend: string;
    };
    levelUpTitle: string;
    levelUpBody: string;
  };
  collectibles: {
    title: string;
    subtitle: string;
    neverPurchasableBadge: string;
    equipBtn: string;
    equippedBadge: string;
    unequipBtn: string;
    unlockConditionLabel: string;
    unlockedBanner: string;
    filterAll: string;
    filterWinter: string;
    filterOwned: string;
    filterLocked: string;
    winterSectionTitle: string;
    winterSectionSub: string;
    winterViewAll: string;
    winterBadge: string;
    hardTaskBadge: string;
    emptyOwned: string;
    shortTitle: string;
    rarity: {
      common: string;
      rare: string;
      epic: string;
      legendary: string;
    };
    slot: {
      weapon: string;
      gear: string;
      emblem: string;
    };
    items: Record<string, { name: string; desc: string; unlockHint: string }>;
  };
  competitions: {
    tournamentsTitle: string;
    dailyEvent: string;
    weeklyEvent: string;
    seasonalEvent: string;
    teamCupEvent: string;
    viewProfileBtn: string;
    privateProfileMsg: string;
    noEventLeaders: string;
    seasonLabel: string;
    eloCupEvent: string;
    squatBlitzEvent: string;
    endsInLabel: string;
    targetLabel: string;
    yourStanding: string;
    toNextRank: string;
    participantsLabel: string;
    joinChallenge: string;
    eloUnit: string;
    hoursShort: string;
    minsShort: string;
    daysShort: string;
    noPositionYet: string;
    podiumTitle: string;
  };
  missions: {
    title: string;
    subtitle: string;
    items: Record<string, { name: string; desc: string }>;
  };
  hero3d: {
    title: string;
    shortTitle: string;
    subtitle: string;
    openBtn: string;
    armorTierLabel: string;
    armorTiers: [string, string, string, string, string];
    equippedLabel: string;
    noWeaponEquipped: string;
    gearSwitcherTitle: string;
    manageArmoryBtn: string;
    orbitTitle: string;
    orbitLabels: {
      reps: string;
      level: string;
      wins: string;
      streak: string;
      quest: string;
      winter: string;
    };
    controls: {
      camFront: string;
      camQuarter: string;
      camBack: string;
      camWeapon: string;
      autoSpin: string;
      pauseSpin: string;
      showControls: string;
      hideControls: string;
      dragHint: string;
      webglFallback: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  ru: {
    brand: 'PUSH-UP DUEL',
    tagline: 'РЕАЛЬНЫЕ ЛЮДИ. РЕАЛЬНАЯ КОНКУРЕНЦИЯ. РЕАЛЬНЫЕ РЕЗУЛЬТАТЫ.',
    nav: {
      home: 'Главная',
      quest: 'Квест',
      training: 'Тренировка',
      arena: 'Арена',
      rankings: 'Рейтинг',
      friends: 'Друзья',
      profile: 'Профиль',
      signOut: 'Выйти',
    },
    common: {
      loading: 'Загрузка...',
      loadMore: 'Загрузить ещё',
      save: 'Сохранить',
      cancel: 'Отмена',
      confirm: 'Подтвердить',
      close: 'Закрыть',
      retry: 'Повторить',
      search: 'Поиск',
      verified: 'Подтверждено камерой',
      manual: 'Ручная запись',
      unverified: 'Не подтверждено',
      offlineBanner: 'Нет подключения к сети — показаны кэшированные данные.',
      installApp: 'Установить приложение',
      installIOS: 'Установить на iOS',
      iosInstallTitle: 'Установка на iPhone / iPad',
      iosInstallSteps: '1. Нажмите кнопку «Поделиться» в Safari. 2. Выберите «На экран „Домой“».',
      noDataYet: 'Пока нет записей',
      onlineAthletes: 'В сети сейчас',
      secondsShort: 'с',
      repsShort: 'повт.',
      back: 'Назад',
    },
    auth: {
      welcomeTitle: 'Соревнуйтесь с реальными атлетами',
      welcomeSubtitle: 'Подтверждайте повторения через камеру, бросайте вызов друзьям в реальном времени и поднимайтесь по лигам от Bronze до Legend.',
      realCompetitionNote: 'Без ботов, без имитации матчей и без вымышленных рейтингов. Только реальные зарегистрированные спортсмены.',
      continueWithGoogle: 'Войти через Google',
      orEmail: 'или по электронной почте',
      signIn: 'Вход',
      register: 'Регистрация',
      forgotPassword: 'Забыли пароль?',
      emailLabel: 'Электронная почта',
      passwordLabel: 'Пароль',
      displayNameLabel: 'Имя и фамилия',
      sendResetLink: 'Отправить ссылку сброса',
      resetSent: 'Письмо для сброса пароля отправлено на вашу почту.',
      backToSignIn: 'Вернуться ко входу',
      verifyEmailTitle: 'Подтвердите электронную почту',
      verifyEmailBody: 'Для защиты рейтинга и участия в матчах подтвердите адрес почты по ссылке в письме.',
      resendVerification: 'Отправить письмо повторно',
      verificationSent: 'Письмо подтверждения отправлено.',
      refreshStatus: 'Я подтвердил почту',
      emailAuthDisabledHint: 'Вход по email пока не включён в Firebase Console (Authentication → Sign-in method → Email/Password). Пока можно войти через Google.',
      showPassword: 'Показать пароль',
      hidePassword: 'Скрыть пароль',
      signInWithEmail: 'Войти по email',
      completeProfileTitle: 'Создание профиля атлета',
      completeProfileSubtitle: 'Выберите уникальное имя пользователя и настройки приватности перед началом тренировок.',
      usernameLabel: 'Имя пользователя (логин)',
      usernameHint: '3–24 символа: строчные латинские буквы, цифры и _',
      usernameTaken: 'Это имя пользователя уже занято.',
      usernameInvalid: 'Используйте 3–24 символа: a-z, 0-9 или _',
      ageGroupLabel: 'Возрастная категория',
      ageAdult: 'Взрослый (18+)',
      ageYouth: 'Юниор (до 18 лет)',
      youthSafetyNote: 'Для юниорских аккаунтов автоматически применяются усиленные настройки приватности (профиль скрыт из общего поиска).',
      createProfileBtn: 'Создать профиль',
      errors: {
        generic: 'Не удалось выполнить вход. Проверьте данные и попробуйте снова.',
        invalidCredentials: 'Неверный email или пароль.',
        invalidEmail: 'Проверьте правильность адреса электронной почты.',
        emailInUse: 'Аккаунт с этим email уже зарегистрирован.',
        weakPassword: 'Пароль должен содержать не менее 6 символов.',
        tooManyRequests: 'Слишком много попыток. Подождите немного и попробуйте снова.',
        networkFailed: 'Нет соединения с сервером. Проверьте интернет.',
        popupBlocked: 'Браузер заблокировал всплывающее окно входа.',
      },
    },
    exercises: {
      pushups: {
        name: 'Отжимания',
        unit: 'повт.',
        shortCue: 'Прямой корпус, локти 90° в нижней точке',
        instructions: [
          'Установите телефон сбоку на уровне пола так, чтобы в кадре были видны плечи, локти, запястья и таз.',
          'Опуститесь до угла в локтевом суставе ≤ 95° с прямым положением корпуса.',
          'Полностью выпрямите руки (≥ 155°) для фиксации чистого повторения.',
        ],
      },
      squats: {
        name: 'Приседания',
        unit: 'повт.',
        shortCue: 'Бедро параллельно полу, колени по носкам',
        instructions: [
          'Расположите камеру под углом 45° или сбоку, чтобы видеть бёдра, колени и голеностоп.',
          'Опуститесь в присед до угла в колене ≤ 100°.',
          'Полностью выпрямитесь в исходное положение (≥ 160°).',
        ],
      },
      situps: {
        name: 'Подъёмы корпуса',
        unit: 'повт.',
        shortCue: 'Контролируемый подъём без рывков шеей',
        instructions: [
          'Поставьте камеру сбоку от коврика так, чтобы были видны плечи, таз и колени.',
          'Согните ноги в коленях и поднимите корпус к бёдрам.',
          'Вернитесь в нижнюю точку с лопатками на полу для завершения повторения.',
        ],
      },
      planks: {
        name: 'Планка',
        unit: 'сек',
        shortCue: 'Нейтральный позвоночник от плеч до пяток',
        instructions: [
          'Расположите камеру сбоку на уровне коврика.',
          'Удерживайте прямую линию между плечами, тазом и лодыжками.',
          'Таймер зачёта идёт только при сохранении правильного положения тела.',
        ],
      },
      pullups: {
        name: 'Подтягивания',
        unit: 'повт.',
        shortCue: 'Подбородок выше перекладины, полный вис',
        instructions: [
          'Установите камеру перед собой или под углом 45°, чтобы были видны плечи, локти и запястья.',
          'Подтянитесь до сгиба локтей ≤ 85° с подбородком у линии перекладины.',
          'Полностью выпрямите руки (≥ 145°) в нижней точке для зачёта повторения.',
        ],
      },
    },
    leagues: {
      Bronze: 'Bronze',
      Silver: 'Silver',
      Gold: 'Gold',
      Platinum: 'Platinum',
      Diamond: 'Diamond',
      Master: 'Master',
      Legend: 'Legend',
    },
    home: {
      athleteOverview: 'Спортивный профиль',
      greetingPrefix: 'Привет',
      greetingSub: 'Ну что, тренируемся сегодня?',
      winterSeasonLabel: 'Зимний сезон',
      daysStreak: 'дней подряд',
      bestRecord: 'рекорд',
      duelSection: 'ДУЭЛЬ',
      duelTitle: 'Дуэль на арене',
      duelSubtitle: 'Один на один. Больше повторов — победа.',
      findOpponentBtn: 'Найти соперника',
      allModes: 'Все режимы',
      questSection: 'НАЧНИ СВОЙ ПУТЬ',
      stageLabel: 'Этап',
      toQuestBtn: 'К квесту',
      intoActionBtn: 'В бой',
      trainingSection: 'ТРЕНИРОВКА',
      xpPerRep: 'XP/повт.',
      xpPerSec: 'XP/сек',
      totalWord: 'всего',
      currentLeague: 'Текущая лига',
      ratingPoints: 'Рейтинг',
      verifiedReps: 'Подтверждённые повторения',
      trainingSessions: 'Тренировки',
      winLossRecord: 'Победы / Поражения',
      weeklyProgress: 'Прогресс за неделю',
      toNextLeague: 'До следующей лиги',
      maxLeagueReached: 'Максимальная лига достигнута',
      startTrainingCta: 'Начать тренировку',
      enterArenaCta: 'Войти в арену',
      recentMatches: 'История матчей',
      noMatchesYet: 'Вы ещё не провели ни одного рейтингового матча.',
      upcomingChallenges: 'Активные испытания',
      recentAchievements: 'Достижения',
      noAchievementsYet: 'Выполните первую подтверждённую тренировку, чтобы открыть достижения.',
      friendActivity: 'Активность друзей',
      noFriendActivity: 'Добавьте друзей, чтобы отслеживать их публичную активность.',
      privacyLimited: 'Скрыто настройками приватности',
      achievements: {
        firstSession: 'Первая подтверждённая сессия',
        fiftyVerified: '50 подтверждённых повторений',
        firstMatchWin: 'Первая победа на арене',
        silverPromotion: 'Выход в лигу Silver',
      },
    },
    quest: {
      title: 'Путь атлета',
      levelShort: 'УР',
      xpLabel: 'XP',
      leagueLabel: 'Лига',
      streakLabel: 'Серия',
      checkpointLabel: 'РУБЕЖ',
      startStageBtn: 'Начать',
      completedBadge: 'Пройден',
      lockedBadge: 'Откроется после предыдущего этапа',
      verifiedProgressHint: 'Засчитываются реальные повторения с камерой',
      zones: {
        meadow: 'Базовый лагерь',
        forest: 'Вершина Арены',
      },
      stages: {
        1: { title: 'База: Отжимания', subtitle: '25 чистых отжиманий' },
        2: { title: 'Опора: Приседания', subtitle: '35 глубоких приседаний' },
        3: { title: 'Статика: Планка', subtitle: '60 сек удержания линии' },
        4: { title: 'Кор: Скручивания', subtitle: '40 подъёмов корпуса' },
        5: { title: 'Хват: Турник', subtitle: '12 подтягиваний с виса' },
        6: { title: 'Рубеж: Выносливость', subtitle: '75 отжиманий суммарно' },
        7: { title: 'Темп: Приседания II', subtitle: '85 глубоких приседаний' },
        8: { title: 'Пресс: Скручивания II', subtitle: '80 подъёмов корпуса' },
        9: { title: 'Пик: Турник II', subtitle: '28 подтягиваний на рубеже' },
      },
    },
    training: {
      title: 'Тренировочная студия',
      subtitle: 'Локальный компьютерный анализ позы через MediaPipe без передачи видео на сервер.',
      cameraMode: 'Камера (MediaPipe)',
      manualMode: 'Ручная запись',
      manualNotice: 'Ручные записи хранятся отдельно и никогда не помечаются как подтверждённые камерой или рейтинговые.',
      instructionsTitle: 'Техника выполнения',
      demoTitle: 'Ориентир техники',
      startWorkout: 'START WORKOUT',
      startCamera: 'Включить камеру и начать',
      requestingCamera: 'Запрос доступа к камере...',
      cameraReady: 'Камера активна',
      flipCamera: 'Переключить камеру',
      cameraPermissionHelp: 'Если камера заблокирована, откройте настройки сайта в браузере (значок замка), разрешите «Камера» и нажмите Повторить.',
      activeWorkoutBadge: 'ЖИВОЙ AI-ТРЕКИНГ',
      workoutModeLabel: 'Режим тренировки',
      modes: {
        standard: { name: 'Свободный подход', desc: 'Базовый счёт чистых повторений ×1.0 XP' },
        timed_sprint: { name: 'Спринт 60с', desc: 'Максимум за 60 секунд · ×1.15 XP' },
        endurance: { name: 'Выносливость 120с', desc: 'Длинный сет 120 секунд · ×1.25 XP' },
        form_accuracy: { name: 'Эталон техники', desc: 'Цель точность ≥90% · ×1.35 XP' },
      },
      pause: 'Пауза',
      resume: 'Продолжить',
      finishSave: 'Завершить и сохранить',
      reset: 'Сброс',
      repsCounter: 'Повторения',
      holdSeconds: 'Удержание (сек)',
      sessionTimer: 'Таймер сессии',
      formQuality: 'Правильность техники',
      earnedXpBanner: 'Начислено опыта',
      levelUpBanner: 'Новый уровень достигнут!',
      accuracyDisclaimer: 'Компьютерное зрение зависит от освещения и ракурса камеры и не гарантирует 100% точность.',
      cameraPrivacyNote: 'Все кадры обрабатываются локально в браузере и никуда не загружаются.',
      cameraErrorPermission: 'Доступ к камере отклонён. Разрешите камеру в настройках Chrome для этого сайта и нажмите «Повторить».',
      cameraErrorNoDevice: 'Камера не обнаружена. Подключите камеру, чтобы начать тренировку.',
      cameraErrorBusy: 'Камера занята другим приложением или вкладкой. Закройте её и попробуйте снова.',
      cameraErrorInsecure: 'Для работы камеры требуется защищённое соединение HTTPS или localhost.',
      retryCamera: 'Повторить',
      exitFullscreen: 'Закрыть',
      feedback: {
        standInFrame: 'Встаньте в полный профиль перед камерой',
        positionSide: 'Повернитесь боком к камере для точного угла',
        goodDepth: 'Отличная глубина — выжимайте вверх',
        goLower: 'Опуститесь ниже',
        extendArms: 'Полностью распрямите рабочее положение',
        holdStraight: 'Держите корпус прямо',
        keepTorsoUp: 'Не заваливайте корпус вперёд',
        chinOverBar: 'Подтяните подбородок выше линии перекладины',
        curlHigher: 'Поднимите корпус выше к бёдрам',
        repCounted: 'Повторение засчитано',
        holdPhoneStill: 'Не двигайте телефон — поставьте его ровно',
        initializingModel: 'Загрузка модели позы...',
      },
      antiCheatStable: 'Камера ровная',
      antiCheatLocked: 'Стоп: телефон двигается!',
      manualForm: {
        repsLabel: 'Количество повторений / секунд',
        durationLabel: 'Длительность (секунды)',
        notesLabel: 'Заметка к тренировке (необязательно)',
        logManualBtn: 'Сохранить ручную запись',
      },
      summary: {
        title: 'Тренировка завершена',
        verifiedBadge: 'Подтверждено локальной камерой',
        manualBadge: 'Ручная запись (не рейтинговая)',
        savedSuccess: 'Сессия сохранена в вашем профиле.',
        startAnother: 'Новая тренировка',
        aiChecking: 'ИИ проверяет кадры тренировки на честность…',
        aiApproved: 'Подтверждено ИИ',
        aiRejected: 'ИИ обнаружил нарушение — подход не засчитан',
        aiRejectedNote: 'Поставьте телефон неподвижно и выполните упражнение с полной амплитудой.',
        aiUnavailable: 'ИИ-проверка временно недоступна (использована защита камеры)',
        aiFormLabel: 'Оценка ИИ',
        aiRepsLabel: 'В кадрах ИИ',
        aiTiltEventsLabel: 'Сдвиги камеры',
      },
    },
    arena: {
      title: 'Соревновательная арена',
      subtitle: 'Матчи 1 на 1 исключительно между реальными зарегистрированными спортсменами.',
      architectureNote: 'Все переходы состояния матча, проверка темпа повторений и расчёт рейтинга выполняются на сервере.',
      selectExercise: 'Упражнение',
      selectFormat: 'Формат матча',
      formats: {
        sprint_60: 'Спринт · 60 сек',
        endurance_120: 'Выносливость · 120 сек',
        target_30: 'До 30 повторений',
      },
      findOpponent: 'Найти реального соперника',
      quickMatch: 'Быстрый матч',
      inviteFriend: 'Пригласить друга',
      pendingInvites: 'Входящие приглашения',
      noPendingInvites: 'Активных приглашений на матч пока нет.',
      acceptInvite: 'Принять',
      rejectInvite: 'Отклонить',
      searchingTitle: 'Поиск реального соперника...',
      searchingDesc: 'Ожидание подключения другого авторизованного атлета с таким же форматом матча.',
      noBotsNotice: 'Система никогда не подставляет ботов или симулированных соперников.',
      cancelSearch: 'Отменить поиск',
      waitingRoomTitle: 'Комната ожидания матча',
      confirmReady: 'Подтвердить готовность',
      waitingForOpponentReady: 'Ожидаем подтверждения соперника...',
      readyConfirmed: 'Готовность подтверждена',
      countdownTitle: 'Синхронизированный старт через',
      liveMatchTitle: 'Прямой матч',
      youLabel: 'Вы',
      opponentLabel: 'Соперник',
      timeRemaining: 'Осталось времени',
      forfeitBtn: 'Завершить досрочно',
      opponentReconnecting: 'Соперник переподключается (льготное окно 20с)...',
      reconnectingNotice: 'Восстановление соединения с ареной...',
      useCameraVerify: 'Повторения с камеры передаются в реальном времени',
      resultsTitle: 'Итоги матча',
      victory: 'Победа',
      defeat: 'Поражение',
      draw: 'Ничья',
      ratingChange: 'Изменение рейтинга',
      serverVerifiedLabel: 'Результат подтверждён сервером',
      backToArena: 'Вернуться на арену',
      sendInviteToFriend: 'Вызвать',
      inviteSent: 'Приглашение отправлено',
      noFriendsToInvite: 'Добавьте друзей, чтобы приглашать их на приватные матчи.',
      validationWarning: 'Сервер отклонил аномальный темп повторений.',
      duelsTab: 'Дуэли',
      tournamentsTab: 'Турниры',
      eventsTab: 'События',
      randomMode: 'Случайный режим',
      soloWarmup: 'Разминка соло',
      recentDuels: 'Недавние дуэли',
      noRecentDuels: 'Сыграй первый поединок 1 на 1 — история появится здесь.',
      recordLabel: 'Победы / Поражения',
      eloLabel: 'Рейтинг Elo',
      chooseModeTitle: 'Выбор режима',
      duelModesTitle: 'Дуэль 1 на 1',
      soloModesTitle: 'Соло-тренировка',
      variationsTitle: 'Вариации упражнения',
      formatDescs: {
        sprint_60: 'Максимум чистых повторов за 60 сек',
        endurance_120: 'Проверка выносливости на 120 сек',
        target_30: 'Кто первым сделает 30 повторов',
      },
      inviteWaitingTitle: 'Приглашение отправлено',
      inviteWaitingBody: 'Ожидаем ответа соперника. Вы можете отменить или сразу найти другого игрока.',
      cancelInviteBtn: 'Отменить приглашение',
      findAnotherPlayer: 'Найти другого игрока',
      inviteRejectedTitle: 'Приглашение отклонено',
      inviteExpiredTitle: 'Игрок не ответил на вызов',
      matchCancelledTitle: 'Дуэль отменена',
      noRatingChangeNote: 'Матч не начался — ваш рейтинг Elo и статистика не изменились.',
      incomingDuelToast: 'Вызов на дуэль',
    },
    rankings: {
      title: 'Рейтинг',
      subtitle: 'Глобальные и дневные таблицы формируются только по реальным аккаунтам.',
      rankTab: 'Ранг',
      repsTab: 'Повторы',
      guildsTab: 'Гильдии',
      globalTab: 'Глобальный',
      friendsTab: 'Друзья',
      weeklyTab: 'Неделя',
      teamsTab: 'Гильдии',
      levelChip: 'Уровень',
      levelColLabel: 'УРОВЕНЬ',
      todayTag: 'Сегодня',
      youLabel: 'Ты',
      noRepsToday: 'сегодня ещё нет повторов',
      levelPrefix: 'Ур.',
      friendsOnly: 'Только друзья',
      rankCol: '#',
      athleteCol: 'Атлет',
      leagueCol: 'Лига',
      ratingCol: 'Рейтинг',
      recordCol: 'В/П',
      weeklyRepsCol: 'За неделю',
      emptyLeaderboard: 'На этой таблице лидеров пока нет зарегистрированных публичных результатов.',
      leagueLadderTitle: 'Шкала соревновательных лиг',
      eloStarterHint: 'Новые игроки начинают с 1000 Elo — это стартовый рейтинг дуэлей 1 на 1: победы повышают его, поражения снижают.',
      manageTeamsCta: 'Создать или вступить в гильдию',
    },
    friends: {
      title: 'Друзья, команды и испытания',
      subtitle: 'Находите реальных спортсменов по логину, создавайте команды и участвуйте в безопасных испытаниях.',
      searchPlaceholder: 'Логин атлета (например, alex_fit)',
      searchBtn: 'Найти',
      sendRequest: 'Добавить в друзья',
      requestSent: 'Заявка отправлена',
      alreadyFriends: 'В друзьях',
      incomingRequests: 'Входящие заявки',
      noIncomingRequests: 'Нет входящих заявок в друзья.',
      accept: 'Принять',
      reject: 'Отклонить',
      friendsList: 'Ваши друзья',
      noFriendsYet: 'У вас пока нет добавленных друзей.',
      challengeFriend: 'Матч 1v1',
      removeFriend: 'Удалить',
      blockUser: 'Заблокировать',
      reportUser: 'Пожаловаться',
      reportReason: 'Причина жалобы',
      reportDetails: 'Опишите ситуацию (минимум 4 символа)',
      submitReport: 'Отправить жалобу',
      reportSubmitted: 'Жалоба зарегистрирована.',
      teamsSection: 'Команды',
      createTeam: 'Создать команду',
      teamName: 'Название команды',
      teamTag: 'Тег (2–6 символов A-Z)',
      teamDescription: 'Описание',
      openTeam: 'Открытая команда',
      joinTeam: 'Вступить',
      leaveTeam: 'Покинуть',
      membersCount: 'участн.',
      teamStatsTitle: 'Рейтинг команд',
      noTeamsYet: 'Пока не создано ни одной открытой команды.',
      challengesSection: 'Безопасные испытания',
      safeCapLabel: 'Безопасный дневной лимит',
      completedLabel: 'Выполнено',
      communityTotalLabel: 'Общий вклад сообщества',
      youthRestrictionNote: 'Публичный поиск ограничен для юниорских аккаунтов.',
      tabFriends: 'Друзья',
      tabFind: 'Поиск',
      tabRequests: 'Заявки',
      tabTeams: 'Команды',
      outgoingRequests: 'Исходящие',
      cancelRequest: 'Отменить',
      suggestedTitle: 'Атлеты',
      copiedLabel: 'Скопировано',
      copyUsername: 'Мой логин',
      friendAcceptedTitle: 'Заявка в друзья принята',
    },
    profile: {
      title: 'Личный профиль',
      memberSince: 'Дата регистрации',
      signedInStatus: 'Вход выполнен',
      levelTitle: 'Уровень',
      xpToNextLevel: 'до уровня',
      statsSection: 'СТАТИСТИКА',
      totalRepsStat: 'Всего повторов',
      sessionsStat: 'Тренировки',
      stagesClearedStat: 'Этапов пройдено',
      bestStreakStat: 'Лучшая серия',
      daysUnit: 'дн.',
      allTimeRepsSection: 'ПОВТОРЫ ЗА ВСЁ ВРЕМЯ',
      arenaSection: 'АРЕНА',
      winsStat: 'Победы',
      drawsStat: 'Ничьи',
      lossesStat: 'Поражения',
      disciplineRanksSection: 'РАНГ',
      placementsSection: 'МЕСТА В РЕЙТИНГЕ',
      firstPlace: '1-е место',
      top3: 'Топ-3',
      top10: 'Топ-10',
      top50: 'Топ-50',
      placementsHint: 'Учитываются реальные позиции в глобальном, недельном и дневном рейтингах.',
      athleteSection: 'КЛУБ И ДРУЗЬЯ',
      guildRow: 'Гильдия',
      noGuild: 'Без гильдии',
      friendsRow: 'Друзья и вызовы',
      settingsSection: 'НАСТРОЙКИ',
      soundEffects: 'Звуковые эффекты',
      winterThemeSetting: 'Зимняя атмосфера (снег и гирлянда)',
      themeSetting: 'Тема оформления',
      themeSavedPerAccount: 'Сохраняется для каждого аккаунта отдельно',
      themes: {
        winter: { name: 'Зима', desc: 'Горы, снег и гирлянда', badge: 'Зимний сезон' },
        sakura: { name: 'Сакура', desc: 'Тории и лепестки', badge: 'Вечерняя сакура' },
        sunset: { name: 'Закат', desc: 'Каньон и искры', badge: 'Золотой закат' },
        light: { name: 'Светлый', desc: 'Чистый дневной', badge: 'Дневной режим' },
        classic: { name: 'Классика', desc: 'Минимал dark', badge: '' },
      },
      dailyReminder: 'Ежедневное напоминание',
      everyDayAt: 'Каждый день в',
      dailyGoalReps: 'Дневная цель (повторов)',
      accountSection: 'АККАУНТ',
      accountsTitle: 'Аккаунты на устройстве',
      accountsSub: 'Переключайтесь между профилями без потери прогресса. Пароли не сохраняются.',
      switchAccountBtn: 'Переключить',
      addAccountBtn: 'Войти в другой аккаунт',
      removeAccountBtn: 'Убрать из списка',
      activeAccountBadge: 'Активен',
      noSavedAccounts: 'Здесь появятся аккаунты, в которые вы входили на этом устройстве.',
      switchHintEmail: 'Выбран аккаунт — введите пароль для входа.',
      switchHintGoogle: 'Нажмите «Войти через Google», чтобы выбрать нужный аккаунт.',
      providerGoogle: 'Google',
      providerEmail: 'Почта',
      signOutSub: 'Профиль и прогресс сохранятся в облаке.',
      deleteAccount: 'Удалить аккаунт',
      deleteAccountSub: 'Стереть профиль и выйти из аккаунта.',
      deleteConfirmTitle: 'Удалить аккаунт навсегда?',
      deleteConfirmBody: 'Профиль, рейтинг и история сессий будут удалены. Это действие нельзя отменить.',
      deleteReauthError: 'Для удаления аккаунта выполните повторный вход и попробуйте снова.',
      privacySettings: 'Приватность и безопасность',
      profileVisibility: 'Видимость профиля',
      activityVisibility: 'Видимость активности для друзей',
      visibilityOptions: {
        public: 'Публичный',
        friends: 'Только друзья',
        private: 'Приватный',
      },
      languageSetting: 'Язык',
      saveSettings: 'Сохранить настройки',
      settingsSaved: 'Настройки профиля обновлены.',
      trainingHistory: 'История тренировок',
      competitionHistory: 'История соревнований',
      noTrainingHistory: 'Тренировочные сессии ещё не записаны.',
      noMatchHistory: 'Матчи ещё не сыграны.',
      notificationsTitle: 'Уведомления',
      markAllRead: 'Отметить все прочитанными',
      noNotifications: 'Новых уведомлений нет.',
      safetyNotice: 'Вы можете в любой момент ограничить видимость профиля или заблокировать нежелательные контакты.',
    },
    offline: {
      badgeOffline: 'Офлайн',
      notSyncedStatus: 'Офлайн-режим (не синхронизировано с сервером)',
      pendingSyncBadge: 'Ожидает синхронизации / Не подтверждено',
      pendingSyncCount: 'Ожидает отправки',
      syncingNow: 'Синхронизация тренировок...',
      syncComplete: 'Фоновая синхронизация завершена',
      entryCardTitle: 'Офлайн-доступ и тренировка',
      transparentNotice: 'Онлайн-вход, обновление облачного рейтинга и живые матчи 1v1 с реальными соперниками требуют подключения к интернету.',
      enterCachedBtn: 'Войти в кэшированный профиль (Офлайн-режим)',
      cachedAccountHint: 'Открывает локально сохранённый профиль и историю тренировок на этом устройстве.',
      continueGuestBtn: 'Продолжить в офлайн-режиме тренировок',
      guestHint: 'Соло-тренировки и подсчёт повторений камерой MediaPipe работают на 100% без сети и сохраняются локально.',
      exitOfflineBtn: 'Войти онлайн',
      onlineActionRequiresNet: 'Эта функция доступна только при подключении к интернету.',
      arenaOfflineTitle: 'Арена недоступна офлайн',
      arenaOfflineBody: 'Поиск реальных соперников, живые матчи 1v1 и обновление рейтинга Elo требуют подключения к сети. Используйте Студию для локальных тренировок.',
      rankingsOfflineNotice: 'Офлайн: показаны кэшированные данные. Облачные рейтинги обновятся при подключении.',
      guestLabel: 'Офлайн-атлет',
    },
    catalog: {
      variationsTitle: 'Вариации отжиманий',
      programsTitle: 'Программы тренировок',
      analyticsTitle: 'Аналитика техники камеры',
      analyticsDesc: 'Сводка стабильности углов суставов, среднего темпа и доли подтверждённых повторов.',
      chartsTitle: 'Детальные графики прогресса',
      unlockedLabel: 'Доступно',
      freeBadge: 'БЕСПЛАТНО',
      items: {
        diamond_pushups: {
          name: 'Алмазные отжимания',
          desc: 'Узкая постановка рук с акцентом на трицепс и внутреннюю часть груди.',
        },
        decline_pushups: {
          name: 'Отжимания с возвышения',
          desc: 'Ноги на опоре для повышенной нагрузки на верх груди и дельты.',
        },
        program_4wk_foundation: {
          name: '4 недели: База силы',
          desc: '4 тренировки в неделю · прогрессия отжиманий и корпуса.',
        },
        program_6wk_calisthenics: {
          name: '6 недель: Калистеника',
          desc: '5 тренировок в неделю · турник, приседания и выносливость.',
        },
        program_8wk_legend: {
          name: '8 недель: Путь чемпиона',
          desc: '5 тренировок в неделю · комплексная подготовка к Арене.',
        },
      },
    },
    levels: {
      tiers: {
        novice: 'Новичок',
        contender: 'Претендент',
        vanguard: 'Авангард',
        titan: 'Титан',
        champion: 'Чемпион',
        legend: 'Легенда',
      },
      levelUpTitle: 'ПОВЫШЕНИЕ УРОВНЯ!',
      levelUpBody: 'Вы достигли нового уровня мастерства за счёт подтверждённых тренировок.',
    },
    collectibles: {
      title: 'Арсенал трофеев и экипировки',
      subtitle: 'Коллекционное оружие и снаряжение открываются исключительно трудом на тренировках и победами на Арене.',
      neverPurchasableBadge: 'Не продаётся · Только за достижения',
      equipBtn: 'Экипировать',
      equippedBadge: 'Экипировано',
      unequipBtn: 'Снять',
      unlockConditionLabel: 'Условие открытия',
      unlockedBanner: 'Получен новый коллекционный трофей!',
      filterAll: 'Все',
      filterWinter: 'Зима',
      filterOwned: 'Мои',
      filterLocked: 'Закрыты',
      winterSectionTitle: 'Зимние артефакты',
      winterSectionSub: 'Не продаются за монеты или деньги — добываются только в тяжёлых битвах и тренировках.',
      winterViewAll: 'Весь арсенал',
      winterBadge: 'Зимний сезон',
      hardTaskBadge: 'Сложное испытание',
      emptyOwned: 'Пока нет открытого снаряжения — выполните тренировку с камерой.',
      shortTitle: 'Снаряжение',
      rarity: {
        common: 'Обычный',
        rare: 'Редкий',
        epic: 'Эпический',
        legendary: 'Легендарный',
      },
      slot: {
        weapon: 'Оружие',
        gear: 'Снаряжение',
        emblem: 'Реликвия',
      },
      items: {
        iron_knuckles: {
          name: 'Железные кастеты',
          desc: 'Боевые накладки новобранца студии, выкованные первым подходом с камерой.',
          unlockHint: '1 подтверждённая тренировка',
        },
        steel_grips: {
          name: 'Стальные хваты',
          desc: 'Усиленные ленты сцепления для стабильного темпа на высоких повторениях.',
          unlockHint: '50 подтверждённых повторов',
        },
        titanium_wristbands: {
          name: 'Титановые напульсники',
          desc: 'Символ дисциплины: три дня подряд без пропусков.',
          unlockHint: 'Серия тренировок 3 дня',
        },
        precision_visor: {
          name: 'Визор точности',
          desc: 'Оптический визор, открываемый за чистоту техники от 90%.',
          unlockHint: '3 сессии с техникой ≥90%',
        },
        obsidian_gauntlets: {
          name: 'Обсидиановые рукавицы',
          desc: 'Тяжёлая броня дуэлянта, победившего в первом честном поединке.',
          unlockHint: '1 победа на Арене',
        },
        carbon_katana: {
          name: 'Карбоновая катана',
          desc: 'Лёгкий сбалансированный клинок атлетов уровня Авангард.',
          unlockHint: 'Достичь 5 уровня',
        },
        storm_halberd: {
          name: 'Алебарда бури',
          desc: 'Оружие штурма, завоёванное в пяти рейтинговых сражениях.',
          unlockHint: '5 побед на Арене',
        },
        vanguard_shield: {
          name: 'Щит Авангарда',
          desc: 'Нагрудный щит пути, вручаемый за прохождение пяти этапов квеста.',
          unlockHint: 'Пройти 5 этапов пути',
        },
        solar_spear: {
          name: 'Солнечное копьё',
          desc: 'Легендарное древко мастеров объёма, преодолевшее отметку 1500 повторов.',
          unlockHint: '1500 подтверждённых повторов',
        },
        apex_aegis_blade: {
          name: 'Клинок Эгиды Апекса',
          desc: 'Высшая реликвия PUSH-UP DUEL для атлетов, покоривших 10 уровень.',
          unlockHint: 'Достичь 10 уровня',
        },
        frostfang_dagger: {
          name: 'Кинжал Ледяного Клыка',
          desc: 'Выкован из вечной стужи для дуэлянтов, доказавших силу в десяти сражениях.',
          unlockHint: '10 побед на Арене',
        },
        glacial_battleaxe: {
          name: 'Секира Ледника',
          desc: 'Тяжёлый зимний топор за безупречную технику в пятнадцати подходах подряд.',
          unlockHint: '15 сессий с техникой ≥90%',
        },
        winter_aegis_shield: {
          name: 'Эгида Вечной Зимы',
          desc: 'Ледяной щит железной дисциплины: две недели тренировок без единого пропуска.',
          unlockHint: 'Серия тренировок 14 дней',
        },
        borealis_spear: {
          name: 'Копьё Северного Сияния',
          desc: 'Легендарное зимнее копьё, покоряющееся лишь тем, кто выковал 3500 повторов.',
          unlockHint: '3500 подтверждённых повторов',
        },
        cryo_crown_emblem: {
          name: 'Корона Вечной Мерзлоты',
          desc: 'Высший символ зимнего чемпиона. Выдаётся за двадцать пять побед в честных дуэлях.',
          unlockHint: '25 побед на Арене',
        },
        permafrost_gauntlets: {
          name: 'Рукавицы Вечной Мерзлоты',
          desc: 'Несокрушимая зимняя реликвия для ветеранов, достигших 15 уровня.',
          unlockHint: 'Достичь 15 уровня',
        },
      },
    },
    competitions: {
      tournamentsTitle: 'Турниры и события',
      dailyEvent: 'Дневной спринт',
      weeklyEvent: 'Недельный кубок',
      seasonalEvent: 'Сезонный чемпионат',
      teamCupEvent: 'Кубок команд',
      viewProfileBtn: 'Профиль атлета',
      privateProfileMsg: 'Этот спортсмен скрыл профиль настройками приватности.',
      noEventLeaders: 'В этом событии пока нет участников.',
      seasonLabel: 'Сезон',
      eloCupEvent: 'Кубок арены',
      squatBlitzEvent: 'Блиц приседаний',
      endsInLabel: 'Осталось',
      targetLabel: 'Цель',
      yourStanding: 'Твоя позиция',
      toNextRank: 'до места выше',
      participantsLabel: 'участн.',
      joinChallenge: 'Начать',
      eloUnit: 'Elo',
      hoursShort: 'ч',
      minsShort: 'м',
      daysShort: 'д',
      noPositionYet: 'Выполни подход с камерой, чтобы войти в зачёт.',
      podiumTitle: 'Лидеры',
    },
    missions: {
      title: 'Миссии и цели атлета',
      subtitle: 'Выполняйте задания с подтверждением камеры и забирайте бонусный XP.',
      items: {
        daily_goal: { name: 'Дневная норма', desc: 'Выполните дневную цель подтверждённых повторений' },
        form_trial: { name: 'Испытание чистоты', desc: 'Завершите 3 тренировки с техникой ≥ 90%' },
        weekly_volume: { name: 'Недельный объём', desc: 'Наберите 200 подтверждённых повторений за неделю' },
        streak_7: { name: 'Железная серия', desc: 'Удерживайте серию тренировок 7 дней подряд' },
        pushup_mastery: { name: 'Мастер отжиманий', desc: 'Выполните 250 подтверждённых отжиманий' },
        arena_champion: { name: 'Покоритель Арены', desc: 'Одержите 5 побед в матчах 1v1' },
        quest_trailblazer: { name: 'Первопроходец пути', desc: 'Завершите 5 этапов Пути атлета' },
      },
    },
    hero3d: {
      title: '3D-герой атлета',
      shortTitle: '3D-герой',
      subtitle: 'Вся одежда, доспехи, оружие и трофеи отражают ваш реальный прогресс.',
      openBtn: 'Открыть 3D',
      armorTierLabel: 'Класс брони',
      armorTiers: ['Стритвир', 'Атлет', 'Боец', 'Авангард', 'Легенда'],
      equippedLabel: 'Экипировано',
      noWeaponEquipped: 'Базовая',
      gearSwitcherTitle: 'Надеть на героя',
      manageArmoryBtn: 'Весь арсенал',
      orbitTitle: 'Достижения вокруг героя',
      orbitLabels: {
        reps: 'Повторы',
        level: 'Уровень',
        wins: 'Победы',
        streak: 'Серия',
        quest: 'Этапы',
        winter: 'Зима',
      },
      controls: {
        camFront: 'Спереди',
        camQuarter: '3/4',
        camBack: 'Спина',
        camWeapon: 'Оружие',
        autoSpin: 'Вращать',
        pauseSpin: 'Пауза',
        showControls: 'Управление',
        hideControls: 'Скрыть',
        dragHint: 'Вращайте пальцем 360°',
        webglFallback: '3D-режим недоступен на этом устройстве. Все награды доступны в арсенале.',
      },
    },
  },
  en: {
    brand: 'PUSH-UP DUEL',
    tagline: 'REAL PEOPLE. REAL COMPETITION. REAL RESULTS.',
    nav: {
      home: 'Home',
      quest: 'Quest',
      training: 'Training',
      arena: 'Arena',
      rankings: 'Rankings',
      friends: 'Friends',
      profile: 'Profile',
      signOut: 'Sign Out',
    },
    common: {
      loading: 'Loading...',
      loadMore: 'Load more',
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      retry: 'Retry',
      search: 'Search',
      verified: 'Camera Verified',
      manual: 'Manual Entry',
      unverified: 'Unverified',
      offlineBanner: 'Offline mode — showing cached data.',
      installApp: 'Install App',
      installIOS: 'Install on iOS',
      iosInstallTitle: 'Install on iPhone / iPad',
      iosInstallSteps: '1. Tap Share in Safari. 2. Scroll and tap Add to Home Screen.',
      noDataYet: 'No records yet',
      onlineAthletes: 'Online now',
      secondsShort: 's',
      repsShort: 'reps',
      back: 'Back',
    },
    auth: {
      welcomeTitle: 'Compete against real athletes',
      welcomeSubtitle: 'Verify repetitions through your camera, challenge friends in real time, and climb competitive leagues from Bronze to Legend.',
      realCompetitionNote: 'No bots, no simulated matches, and no fabricated ratings. Every competitor is a genuine registered athlete.',
      continueWithGoogle: 'Continue with Google',
      orEmail: 'or use email and password',
      signIn: 'Sign In',
      register: 'Register',
      forgotPassword: 'Forgot password?',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      displayNameLabel: 'Display name',
      sendResetLink: 'Send reset link',
      resetSent: 'Password reset link sent to your email.',
      backToSignIn: 'Back to Sign In',
      verifyEmailTitle: 'Verify your email address',
      verifyEmailBody: 'To protect competitive integrity and join matches, please verify your email via the link we sent.',
      resendVerification: 'Resend verification email',
      verificationSent: 'Verification email sent.',
      refreshStatus: 'I verified my email',
      emailAuthDisabledHint: 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use Google Sign-In for now.',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      signInWithEmail: 'Sign in with Email',
      completeProfileTitle: 'Complete Athlete Profile',
      completeProfileSubtitle: 'Choose a unique username and privacy preference before your first session.',
      usernameLabel: 'Username',
      usernameHint: '3–24 characters: lowercase letters, numbers, and _',
      usernameTaken: 'This username is already taken.',
      usernameInvalid: 'Use 3–24 lowercase letters, digits, or _',
      ageGroupLabel: 'Age group',
      ageAdult: 'Adult (18+)',
      ageYouth: 'Youth (under 18)',
      youthSafetyNote: 'Youth accounts automatically enforce stricter privacy defaults and stay hidden from public search.',
      createProfileBtn: 'Create Profile',
      errors: {
        generic: 'Authentication failed. Check your credentials and try again.',
        invalidCredentials: 'Invalid email or password.',
        invalidEmail: 'Please enter a valid email address.',
        emailInUse: 'An account with this email already exists.',
        weakPassword: 'Password must be at least 6 characters.',
        tooManyRequests: 'Too many attempts. Please wait a moment and try again.',
        networkFailed: 'Network error. Check your internet connection.',
        popupBlocked: 'Sign-in popup was blocked by your browser.',
      },
    },
    exercises: {
      pushups: {
        name: 'Push-ups',
        unit: 'reps',
        shortCue: 'Straight torso, elbows ≤ 95° at bottom',
        instructions: [
          'Place your phone on the floor from the side so shoulders, elbows, wrists, and hips are visible.',
          'Lower until elbow angle reaches ≤ 95° with a steady plank line.',
          'Extend arms fully (≥ 155°) to register a complete verified repetition.',
        ],
      },
      squats: {
        name: 'Squats',
        unit: 'reps',
        shortCue: 'Thighs parallel, knees aligned over toes',
        instructions: [
          'Position the camera at 45° or side profile showing hips, knees, and ankles.',
          'Descend until knee angle reaches ≤ 100°.',
          'Stand back up fully (≥ 160°) to complete the rep.',
        ],
      },
      situps: {
        name: 'Sit-ups',
        unit: 'reps',
        shortCue: 'Controlled crunch without pulling the neck',
        instructions: [
          'Place the camera to the side of your mat showing shoulders, hips, and knees.',
          'Bend knees and raise torso toward thighs.',
          'Lower shoulder blades back to the floor to complete the rep.',
        ],
      },
      planks: {
        name: 'Plank',
        unit: 'sec',
        shortCue: 'Neutral spine from shoulders to heels',
        instructions: [
          'Place the camera at floor level in side profile.',
          'Maintain a straight line across shoulders, hips, and ankles.',
          'Active hold seconds only advance while proper alignment is detected.',
        ],
      },
      pullups: {
        name: 'Pull-ups',
        unit: 'reps',
        shortCue: 'Chin over bar, full dead-hang extension',
        instructions: [
          'Set the camera in front or 45° angle showing shoulders, elbows, and wrists.',
          'Pull until elbows flex ≤ 85° with chin level to your hands.',
          'Extend arms fully (≥ 145°) at the bottom to verify the repetition.',
        ],
      },
    },
    leagues: {
      Bronze: 'Bronze',
      Silver: 'Silver',
      Gold: 'Gold',
      Platinum: 'Platinum',
      Diamond: 'Diamond',
      Master: 'Master',
      Legend: 'Legend',
    },
    home: {
      athleteOverview: 'Athlete Overview',
      greetingPrefix: 'Hello',
      greetingSub: 'Ready to train today?',
      winterSeasonLabel: 'Winter season',
      daysStreak: 'day streak',
      bestRecord: 'best',
      duelSection: 'DUEL',
      duelTitle: 'Arena Duel',
      duelSubtitle: 'Head to head. Most verified reps wins.',
      findOpponentBtn: 'Find Opponent',
      allModes: 'All modes',
      questSection: 'START YOUR PATH',
      stageLabel: 'Stage',
      toQuestBtn: 'To Quest',
      intoActionBtn: 'Train Now',
      trainingSection: 'TRAINING',
      xpPerRep: 'XP/rep',
      xpPerSec: 'XP/sec',
      totalWord: 'total',
      currentLeague: 'Current League',
      ratingPoints: 'Rating Points',
      verifiedReps: 'Verified Reps',
      trainingSessions: 'Training Sessions',
      winLossRecord: 'Win / Loss',
      weeklyProgress: 'Weekly Progress',
      toNextLeague: 'To next league',
      maxLeagueReached: 'Top league reached',
      startTrainingCta: 'Start Training',
      enterArenaCta: 'Enter Arena',
      recentMatches: 'Match History',
      noMatchesYet: 'You have not played any competitive matches yet.',
      upcomingChallenges: 'Active Challenges',
      recentAchievements: 'Achievements',
      noAchievementsYet: 'Complete your first verified training session to unlock achievements.',
      friendActivity: 'Friend Activity',
      noFriendActivity: 'Add friends to see their permitted activity here.',
      privacyLimited: 'Restricted by privacy settings',
      achievements: {
        firstSession: 'First Verified Session',
        fiftyVerified: '50 Verified Reps',
        firstMatchWin: 'First Arena Victory',
        silverPromotion: 'Silver League Promotion',
      },
    },
    quest: {
      title: 'Athletic Path',
      levelShort: 'LVL',
      xpLabel: 'XP',
      leagueLabel: 'League',
      streakLabel: 'Streak',
      checkpointLabel: 'MILESTONE',
      startStageBtn: 'Start',
      completedBadge: 'Cleared',
      lockedBadge: 'Complete the previous stage to unlock',
      verifiedProgressHint: 'Backed by camera-verified training reps',
      zones: {
        meadow: 'Base Camp',
        forest: 'Summit Arena',
      },
      stages: {
        1: { title: 'Base: Push-ups', subtitle: '25 verified push-ups' },
        2: { title: 'Drive: Squats', subtitle: '35 deep squats' },
        3: { title: 'Core: Plank Hold', subtitle: '60s aligned plank' },
        4: { title: 'Pace: Sit-ups', subtitle: '40 controlled sit-ups' },
        5: { title: 'Grip: Pull-ups', subtitle: '12 full-range pull-ups' },
        6: { title: 'Milestone: Endurance', subtitle: '75 verified push-ups' },
        7: { title: 'Stride: Squats II', subtitle: '85 summit squats' },
        8: { title: 'Core: Sit-ups II', subtitle: '80 verified sit-ups' },
        9: { title: 'Peak: Pull-ups II', subtitle: '28 verified pull-ups' },
      },
    },
    training: {
      title: 'Training Studio',
      subtitle: 'Local on-device MediaPipe pose tracking. Video frames never leave your browser.',
      cameraMode: 'Camera (MediaPipe)',
      manualMode: 'Manual Log',
      manualNotice: 'Manual logs are stored separately and never marked as camera-verified or competitive.',
      instructionsTitle: 'Form Instructions',
      demoTitle: 'Form Reference',
      startWorkout: 'START WORKOUT',
      startCamera: 'Start Camera & Track',
      requestingCamera: 'Requesting camera permission...',
      cameraReady: 'Camera active',
      flipCamera: 'Flip Camera',
      cameraPermissionHelp: 'If camera access is blocked, open your browser site settings (lock icon), set Camera to Allow, and tap Retry.',
      activeWorkoutBadge: 'LIVE AI TRACKING',
      workoutModeLabel: 'Workout Mode',
      modes: {
        standard: { name: 'Standard Set', desc: 'Clean rep counting at ×1.0 XP' },
        timed_sprint: { name: '60s Timed Sprint', desc: 'Max clean reps in 60s · ×1.15 XP' },
        endurance: { name: '120s Endurance', desc: 'Long 120s stamina set · ×1.25 XP' },
        form_accuracy: { name: 'Form Precision', desc: 'Target ≥90% technique · ×1.35 XP' },
      },
      pause: 'Pause',
      resume: 'Resume',
      finishSave: 'Finish & Save',
      reset: 'Reset',
      repsCounter: 'Repetitions',
      holdSeconds: 'Hold Seconds',
      sessionTimer: 'Session Timer',
      formQuality: 'Form Consistency',
      earnedXpBanner: 'XP Earned',
      levelUpBanner: 'Level Up Achieved!',
      accuracyDisclaimer: 'Camera tracking depends on lighting and framing and is not 100% infallible.',
      cameraPrivacyNote: 'Camera frames are processed locally on your device and never uploaded or stored.',
      cameraErrorPermission: 'Camera access was denied. Enable camera permissions in Chrome settings and tap Retry.',
      cameraErrorNoDevice: 'No camera detected. Connect a camera to start a workout.',
      cameraErrorBusy: 'Camera is in use by another app or tab. Close it and try again.',
      cameraErrorInsecure: 'Camera access requires a secure HTTPS or localhost connection.',
      retryCamera: 'Retry',
      exitFullscreen: 'Close',
      feedback: {
        standInFrame: 'Step into full side profile within the frame',
        positionSide: 'Angle sideways toward the camera for accurate joint tracking',
        goodDepth: 'Good depth — drive back up',
        goLower: 'Lower deeper for full range',
        extendArms: 'Extend fully at the top',
        holdStraight: 'Keep your body aligned straight',
        keepTorsoUp: 'Keep your chest upright without collapsing forward',
        chinOverBar: 'Pull higher so your chin clears the bar',
        curlHigher: 'Curl your torso higher toward your knees',
        repCounted: 'Rep verified',
        holdPhoneStill: 'Keep your phone still on a stable surface',
        initializingModel: 'Loading pose landmark model...',
      },
      antiCheatStable: 'Camera steady',
      antiCheatLocked: 'Paused: phone moving!',
      manualForm: {
        repsLabel: 'Repetitions / Seconds',
        durationLabel: 'Duration (seconds)',
        notesLabel: 'Session notes (optional)',
        logManualBtn: 'Save Manual Entry',
      },
      summary: {
        title: 'Session Complete',
        verifiedBadge: 'Locally Camera-Verified',
        manualBadge: 'Manual Record (Unranked)',
        savedSuccess: 'Training session saved to your database profile.',
        startAnother: 'Start Another Session',
        aiChecking: 'AI is verifying your workout frames for fair play…',
        aiApproved: 'AI Verified',
        aiRejected: 'AI flagged invalid form — set not counted',
        aiRejectedNote: 'Keep the phone stationary and perform the exercise with full range of motion.',
        aiUnavailable: 'AI verification unavailable right now (on-device guard used)',
        aiFormLabel: 'AI Form',
        aiRepsLabel: 'AI Frames',
        aiTiltEventsLabel: 'Camera shifts',
      },
    },
    arena: {
      title: 'Competitive Arena',
      subtitle: 'Real-time 1v1 matches strictly between verified human athletes.',
      architectureNote: 'Match state transitions, rep cadence validation, and Elo rating updates are authoritative on the server.',
      selectExercise: 'Exercise',
      selectFormat: 'Match Format',
      formats: {
        sprint_60: 'Sprint · 60s',
        endurance_120: 'Endurance · 120s',
        target_30: 'First to 30 Reps',
      },
      findOpponent: 'Find Opponent',
      quickMatch: 'Quick Match',
      inviteFriend: 'Invite Friend',
      pendingInvites: 'Incoming Invites',
      noPendingInvites: 'No pending match invitations.',
      acceptInvite: 'Accept',
      rejectInvite: 'Decline',
      searchingTitle: 'Searching for a real opponent...',
      searchingDesc: 'Waiting for another authenticated athlete to queue for the same exercise and format.',
      noBotsNotice: 'PUSH-UP DUEL never substitutes bots or simulated opponents.',
      cancelSearch: 'Cancel Search',
      waitingRoomTitle: 'Match Waiting Room',
      confirmReady: 'Confirm Ready',
      waitingForOpponentReady: 'Waiting for opponent confirmation...',
      readyConfirmed: 'Ready confirmed',
      countdownTitle: 'Synchronized Start In',
      liveMatchTitle: 'Live Match',
      youLabel: 'You',
      opponentLabel: 'Opponent',
      timeRemaining: 'Time Remaining',
      forfeitBtn: 'Forfeit Match',
      opponentReconnecting: 'Opponent reconnecting (20s grace window)...',
      reconnectingNotice: 'Reconnecting to arena session...',
      useCameraVerify: 'Camera-verified reps stream live to the match server',
      resultsTitle: 'Match Results',
      victory: 'Victory',
      defeat: 'Defeat',
      draw: 'Draw',
      ratingChange: 'Rating Change',
      serverVerifiedLabel: 'Server-validated outcome',
      backToArena: 'Back to Arena',
      sendInviteToFriend: 'Challenge',
      inviteSent: 'Invite Sent',
      noFriendsToInvite: 'Add friends first to send private match invitations.',
      validationWarning: 'Server rejected an implausible rep cadence.',
      duelsTab: 'Duels',
      tournamentsTab: 'Tournaments',
      eventsTab: 'Events',
      randomMode: 'Random mode',
      soloWarmup: 'Solo warmup',
      recentDuels: 'Recent duels',
      noRecentDuels: 'Play your first 1v1 match to see your history here.',
      recordLabel: 'Wins / Losses',
      eloLabel: 'Elo rating',
      chooseModeTitle: 'Select Mode',
      duelModesTitle: '1v1 Duel',
      soloModesTitle: 'Solo Training',
      variationsTitle: 'Exercise Variations',
      formatDescs: {
        sprint_60: 'Most verified reps in 60 seconds',
        endurance_120: 'Endurance showdown for 120 seconds',
        target_30: 'First athlete to reach 30 reps',
      },
      inviteWaitingTitle: 'Challenge Sent',
      inviteWaitingBody: 'Waiting for opponent response. Cancel anytime or search for another athlete.',
      cancelInviteBtn: 'Cancel Invite',
      findAnotherPlayer: 'Find Another Player',
      inviteRejectedTitle: 'Invite Declined',
      inviteExpiredTitle: 'Player Did Not Respond',
      matchCancelledTitle: 'Duel Cancelled',
      noRatingChangeNote: 'The match did not start — your Elo rating and record were not affected.',
      incomingDuelToast: 'Duel Challenge',
    },
    rankings: {
      title: 'Rankings',
      subtitle: 'Standings built strictly from genuine registered accounts.',
      rankTab: 'Rank',
      repsTab: 'Reps',
      guildsTab: 'Teams',
      globalTab: 'Global',
      friendsTab: 'Friends',
      weeklyTab: 'Weekly',
      teamsTab: 'Teams',
      levelChip: 'Level',
      levelColLabel: 'LEVEL',
      todayTag: 'Today',
      youLabel: 'You',
      noRepsToday: 'no verified reps logged today yet',
      levelPrefix: 'Lvl.',
      friendsOnly: 'Friends only',
      rankCol: 'Rank',
      athleteCol: 'Athlete',
      leagueCol: 'League',
      ratingCol: 'Rating',
      recordCol: 'W/L',
      weeklyRepsCol: 'Weekly',
      emptyLeaderboard: 'No public registered rankings match this filter yet.',
      leagueLadderTitle: 'Competitive League Ladder',
      eloStarterHint: 'New athletes start at 1000 Elo — the standard 1v1 duel rating: wins raise it, losses lower it.',
      manageTeamsCta: 'Create or join a team',
    },
    friends: {
      title: 'Friends, Teams & Challenges',
      subtitle: 'Connect by username, build training teams, and track safe daily and weekly challenges.',
      searchPlaceholder: 'Search username (e.g. alex_fit)',
      searchBtn: 'Search',
      sendRequest: 'Add Friend',
      requestSent: 'Request Sent',
      alreadyFriends: 'Friends',
      incomingRequests: 'Incoming Requests',
      noIncomingRequests: 'No pending friend requests.',
      accept: 'Accept',
      reject: 'Decline',
      friendsList: 'Your Friends',
      noFriendsYet: 'You have not added any friends yet.',
      challengeFriend: '1v1 Match',
      removeFriend: 'Remove',
      blockUser: 'Block',
      reportUser: 'Report',
      reportReason: 'Report Reason',
      reportDetails: 'Describe the issue (min 4 characters)',
      submitReport: 'Submit Report',
      reportSubmitted: 'Report submitted for review.',
      teamsSection: 'Teams',
      createTeam: 'Create Team',
      teamName: 'Team Name',
      teamTag: 'Tag (2–6 uppercase chars)',
      teamDescription: 'Description',
      openTeam: 'Open Team',
      joinTeam: 'Join',
      leaveTeam: 'Leave',
      membersCount: 'members',
      teamStatsTitle: 'Team Standings',
      noTeamsYet: 'No open teams created yet.',
      challengesSection: 'Safe Challenges',
      safeCapLabel: 'Safe daily cap',
      completedLabel: 'Completed',
      communityTotalLabel: 'Community verified total',
      youthRestrictionNote: 'Youth accounts are excluded from public discovery.',
      tabFriends: 'Friends',
      tabFind: 'Find',
      tabRequests: 'Requests',
      tabTeams: 'Teams',
      outgoingRequests: 'Sent',
      cancelRequest: 'Cancel',
      suggestedTitle: 'Athletes',
      copiedLabel: 'Copied',
      copyUsername: 'My handle',
      friendAcceptedTitle: 'Friend Request Accepted',
    },
    profile: {
      title: 'Athlete Profile',
      memberSince: 'Registered',
      signedInStatus: 'Signed in',
      levelTitle: 'Level',
      xpToNextLevel: 'to level',
      statsSection: 'STATISTICS',
      totalRepsStat: 'Total Reps',
      sessionsStat: 'Workouts',
      stagesClearedStat: 'Stages Cleared',
      bestStreakStat: 'Best Streak',
      daysUnit: 'days',
      allTimeRepsSection: 'ALL-TIME REPS',
      arenaSection: 'ARENA',
      winsStat: 'Wins',
      drawsStat: 'Draws',
      lossesStat: 'Losses',
      disciplineRanksSection: 'DISCIPLINE RANKS',
      placementsSection: 'RANKING PLACEMENTS',
      firstPlace: '1st Place',
      top3: 'Top 3',
      top10: 'Top 10',
      top50: 'Top 50',
      placementsHint: 'Tracked from your live standings across global, weekly, and daily leaderboards.',
      athleteSection: 'CLUB & SOCIAL',
      guildRow: 'Team / Guild',
      noGuild: 'No team joined',
      friendsRow: 'Friends & Challenges',
      settingsSection: 'SETTINGS',
      soundEffects: 'Sound Effects',
      winterThemeSetting: 'Winter atmosphere (snow & lights)',
      themeSetting: 'Theme',
      themeSavedPerAccount: 'Saved separately for each account',
      themes: {
        winter: { name: 'Winter', desc: 'Peaks, snow & lights', badge: 'Winter season' },
        sakura: { name: 'Sakura', desc: 'Torii & night petals', badge: 'Sakura night' },
        sunset: { name: 'Sunset', desc: 'Canyon & embers', badge: 'Golden sunset' },
        light: { name: 'Light', desc: 'Crisp daylight', badge: 'Daylight mode' },
        classic: { name: 'Classic', desc: 'Minimal dark', badge: '' },
      },
      dailyReminder: 'Daily Reminder',
      everyDayAt: 'Every day at',
      dailyGoalReps: 'Daily Target (reps)',
      accountSection: 'ACCOUNT',
      accountsTitle: 'Accounts on this device',
      accountsSub: 'Switch between profiles while keeping every account’s progress. Passwords are never saved.',
      switchAccountBtn: 'Switch',
      addAccountBtn: 'Sign in with another account',
      removeAccountBtn: 'Remove',
      activeAccountBadge: 'Active',
      noSavedAccounts: 'Accounts you sign into on this device will appear here.',
      switchHintEmail: 'Account selected — enter your password to sign in.',
      switchHintGoogle: 'Tap Continue with Google to pick your account.',
      providerGoogle: 'Google',
      providerEmail: 'Email',
      signOutSub: 'Your verified progress stays safely synced.',
      deleteAccount: 'Delete Account',
      deleteAccountSub: 'Permanently erase your profile and sign out.',
      deleteConfirmTitle: 'Delete your account permanently?',
      deleteConfirmBody: 'Your profile, ratings, and saved records will be removed. This cannot be undone.',
      deleteReauthError: 'Please sign in again recently before deleting your account.',
      privacySettings: 'Privacy & Safety Controls',
      profileVisibility: 'Profile Visibility',
      activityVisibility: 'Friend Activity Visibility',
      visibilityOptions: {
        public: 'Public',
        friends: 'Friends Only',
        private: 'Private',
      },
      languageSetting: 'Language',
      saveSettings: 'Save Settings',
      settingsSaved: 'Profile settings saved.',
      trainingHistory: 'Training History',
      competitionHistory: 'Competition History',
      noTrainingHistory: 'No training sessions recorded yet.',
      noMatchHistory: 'No completed matches yet.',
      notificationsTitle: 'Notifications',
      markAllRead: 'Mark all read',
      noNotifications: 'No notifications yet.',
      safetyNotice: 'You control who views your profile and can block or report unwanted contact anytime.',
    },
    offline: {
      badgeOffline: 'Offline',
      notSyncedStatus: 'Offline Mode (Not synced with server)',
      pendingSyncBadge: 'Pending Sync / Unverified',
      pendingSyncCount: 'Pending sync',
      syncingNow: 'Syncing offline workouts...',
      syncComplete: 'Background sync complete',
      entryCardTitle: 'Offline Access & Training',
      transparentNotice: 'Online account sign-in, cloud leaderboard updates, and live human-vs-human matches require an internet connection.',
      enterCachedBtn: 'Enter Cached Profile (Offline Mode)',
      cachedAccountHint: 'Opens your locally cached profile and workout history on this device.',
      continueGuestBtn: 'Continue in Offline Training Mode',
      guestHint: 'Solo workouts and client-side MediaPipe camera rep counting work 100% offline and save locally.',
      exitOfflineBtn: 'Sign in Online',
      onlineActionRequiresNet: 'This online action requires an internet connection.',
      arenaOfflineTitle: 'Arena Unavailable Offline',
      arenaOfflineBody: 'Live human matchmaking, real-time 1v1 matches, and Elo updates require an internet connection. Use Training Studio for offline solo workouts.',
      rankingsOfflineNotice: 'Offline: showing cached data. Cloud leaderboards will refresh when connectivity returns.',
      guestLabel: 'Offline Athlete',
    },
    catalog: {
      variationsTitle: 'Push-up Variations',
      programsTitle: 'Training Programs',
      analyticsTitle: 'Camera Form Analytics',
      analyticsDesc: 'Breakdown of joint stability, cadence consistency, and camera-verified rep accuracy.',
      chartsTitle: 'Detailed Progress Charts',
      unlockedLabel: 'Unlocked',
      freeBadge: 'FREE',
      items: {
        diamond_pushups: {
          name: 'Diamond Push-ups',
          desc: 'Close-grip push-up variation targeting triceps and inner chest.',
        },
        decline_pushups: {
          name: 'Decline Push-ups',
          desc: 'Feet-elevated push-up variation increasing upper-chest load.',
        },
        program_4wk_foundation: {
          name: '4-Week Strength Foundation',
          desc: '4 sessions/week · progressive push-up & core conditioning.',
        },
        program_6wk_calisthenics: {
          name: '6-Week Calisthenics Builder',
          desc: '5 sessions/week · pull-up, squat & endurance progression.',
        },
        program_8wk_legend: {
          name: '8-Week Champion Peak',
          desc: '5 sessions/week · full-body competitive Arena conditioning.',
        },
      },
    },
    levels: {
      tiers: {
        novice: 'Novice',
        contender: 'Contender',
        vanguard: 'Vanguard',
        titan: 'Titan',
        champion: 'Champion',
        legend: 'Legend',
      },
      levelUpTitle: 'LEVEL UP!',
      levelUpBody: 'Your verified workouts unlocked a new athletic level.',
    },
    collectibles: {
      title: 'Trophy Armory & Gear',
      subtitle: 'Collectible weapons and gear are earned purely through verified workouts and Arena victories—never sold for money.',
      neverPurchasableBadge: 'Earned Only · Never Purchasable',
      equipBtn: 'Equip',
      equippedBadge: 'Equipped',
      unequipBtn: 'Unequip',
      unlockConditionLabel: 'Unlock requirement',
      unlockedBanner: 'New collectible gear unlocked!',
      filterAll: 'All',
      filterWinter: 'Winter',
      filterOwned: 'Owned',
      filterLocked: 'Locked',
      winterSectionTitle: 'Winter Artifacts',
      winterSectionSub: 'Never sold for coins or money — earned strictly through tough duels and verified training.',
      winterViewAll: 'Full Armory',
      winterBadge: 'Winter Season',
      hardTaskBadge: 'Hard Trial',
      emptyOwned: 'No gear unlocked yet — complete a camera-verified workout.',
      shortTitle: 'Gear',
      rarity: {
        common: 'Common',
        rare: 'Rare',
        epic: 'Epic',
        legendary: 'Legendary',
      },
      slot: {
        weapon: 'Weapon',
        gear: 'Gear',
        emblem: 'Relic',
      },
      items: {
        iron_knuckles: {
          name: 'Iron Knuckles',
          desc: 'Forged from your very first camera-verified studio session.',
          unlockHint: '1 verified workout',
        },
        steel_grips: {
          name: 'Steel Grips',
          desc: 'Reinforced wrist wraps built for high-volume pacing.',
          unlockHint: '50 verified reps',
        },
        titanium_wristbands: {
          name: 'Titanium Wristbands',
          desc: 'Mark of consistency across three consecutive training days.',
          unlockHint: '3-day streak',
        },
        precision_visor: {
          name: 'Precision Visor',
          desc: 'Awarded for maintaining ≥90% technique across three workouts.',
          unlockHint: '3 sessions with ≥90% form',
        },
        obsidian_gauntlets: {
          name: 'Obsidian Gauntlets',
          desc: 'Duelist gauntlets claimed upon your first Arena victory.',
          unlockHint: '1 Arena win',
        },
        carbon_katana: {
          name: 'Carbon Katana',
          desc: 'Balanced carbon-weave blade awarded at Vanguard Level 5.',
          unlockHint: 'Reach Level 5',
        },
        storm_halberd: {
          name: 'Storm Halberd',
          desc: 'Battlefield polearm earned by winning five ranked duels.',
          unlockHint: '5 Arena wins',
        },
        vanguard_shield: {
          name: 'Vanguard Shield',
          desc: 'Crested shield earned by clearing five Quest stages.',
          unlockHint: 'Clear 5 Quest stages',
        },
        solar_spear: {
          name: 'Solar Spear',
          desc: 'Legendary polearm reserved for athletes surpassing 1,500 verified reps.',
          unlockHint: '1,500 verified reps',
        },
        apex_aegis_blade: {
          name: 'Apex Aegis Blade',
          desc: 'Supreme PUSH-UP DUEL relic unlocked at Level 10.',
          unlockHint: 'Reach Level 10',
        },
        frostfang_dagger: {
          name: 'Frostfang Dagger',
          desc: 'Forged in deep frost for duelists who claim ten Arena victories.',
          unlockHint: '10 Arena wins',
        },
        glacial_battleaxe: {
          name: 'Glacial Battleaxe',
          desc: 'Heavy winter axe earned by maintaining ≥90% form across fifteen sessions.',
          unlockHint: '15 sessions with ≥90% form',
        },
        winter_aegis_shield: {
          name: 'Winter Aegis Shield',
          desc: 'Cryo shield of iron discipline: train fourteen consecutive days without missing.',
          unlockHint: '14-day streak',
        },
        borealis_spear: {
          name: 'Borealis Spear',
          desc: 'Legendary winter spear reserved for athletes surpassing 3,500 verified reps.',
          unlockHint: '3,500 verified reps',
        },
        cryo_crown_emblem: {
          name: 'Cryo Crown Emblem',
          desc: 'Ultimate emblem of the Winter Champion, claimed after twenty-five duel victories.',
          unlockHint: '25 Arena wins',
        },
        permafrost_gauntlets: {
          name: 'Permafrost Gauntlets',
          desc: 'Relentless winter relic granted to veterans who reach Level 15.',
          unlockHint: 'Reach Level 15',
        },
      },
    },
    competitions: {
      tournamentsTitle: 'Tournaments & Events',
      dailyEvent: 'Daily Sprint',
      weeklyEvent: 'Weekly Cup',
      seasonalEvent: 'Seasonal Championship',
      teamCupEvent: 'Team Clash Cup',
      viewProfileBtn: 'Athlete Profile',
      privateProfileMsg: 'This athlete keeps their profile private.',
      noEventLeaders: 'No active participants recorded in this event yet.',
      seasonLabel: 'Season',
      eloCupEvent: 'Arena Cup',
      squatBlitzEvent: 'Squat Blitz',
      endsInLabel: 'Ends in',
      targetLabel: 'Target',
      yourStanding: 'Your standing',
      toNextRank: 'to rank up',
      participantsLabel: 'athletes',
      joinChallenge: 'Start',
      eloUnit: 'Elo',
      hoursShort: 'h',
      minsShort: 'm',
      daysShort: 'd',
      noPositionYet: 'Complete a camera session to enter the standings.',
      podiumTitle: 'Leaders',
    },
    missions: {
      title: 'Athlete Missions',
      subtitle: 'Complete verified goals and trials to earn extra XP.',
      items: {
        daily_goal: { name: 'Daily Quota', desc: 'Hit your daily verified repetition goal' },
        form_trial: { name: 'Form Trial', desc: 'Finish 3 verified sessions with ≥90% form' },
        weekly_volume: { name: 'Weekly Volume', desc: 'Log 200 verified reps this week' },
        streak_7: { name: 'Iron Streak', desc: 'Maintain a 7-day consecutive training streak' },
        pushup_mastery: { name: 'Push-up Mastery', desc: 'Accumulate 250 verified push-ups' },
        arena_champion: { name: 'Arena Champion', desc: 'Win 5 ranked 1v1 duels' },
        quest_trailblazer: { name: 'Quest Trailblazer', desc: 'Complete 5 stages on the Athletic Path' },
      },
    },
    hero3d: {
      title: '3D Athlete Hero',
      shortTitle: '3D Hero',
      subtitle: 'Clothing, armor, weapons, and orbiting trophies reflect your real training progress.',
      openBtn: 'Open 3D',
      armorTierLabel: 'Armor Tier',
      armorTiers: ['Streetwear', 'Athlete', 'Fighter', 'Vanguard', 'Legend'],
      equippedLabel: 'Equipped',
      noWeaponEquipped: 'Base',
      gearSwitcherTitle: 'Equip on Hero',
      manageArmoryBtn: 'Full Armory',
      orbitTitle: 'Orbiting Achievements',
      orbitLabels: {
        reps: 'Reps',
        level: 'Level',
        wins: 'Wins',
        streak: 'Streak',
        quest: 'Stages',
        winter: 'Winter',
      },
      controls: {
        camFront: 'Front',
        camQuarter: '3/4',
        camBack: 'Back',
        camWeapon: 'Weapon',
        autoSpin: 'Spin',
        pauseSpin: 'Pause',
        showControls: 'Controls',
        hideControls: 'Hide',
        dragHint: 'Drag to orbit 360°',
        webglFallback: '3D view is unavailable on this device. All gear remains in your Armory.',
      },
    },
  },
  tg: {
    brand: 'PUSH-UP DUEL',
    tagline: 'ОДАМОНИ ВОҚЕӢ. РАҚОБАТИ ВОҚЕӢ. НАТИҶАИ ВОҚЕӢ.',
    nav: {
      home: 'Асосӣ',
      quest: 'Масир',
      training: 'Машқ',
      arena: 'Арена',
      rankings: 'Рейтинг',
      friends: 'Дӯстон',
      profile: 'Профил',
      signOut: 'Баромад',
    },
    common: {
      loading: 'Боргирӣ...',
      loadMore: 'Боргирии бештар',
      save: 'Нигоҳ доштан',
      cancel: 'Бекор кардан',
      confirm: 'Тасдиқ',
      close: 'Пӯшидан',
      retry: 'Такрор',
      search: 'Ҷустуҷӯ',
      verified: 'Тасдиқи камера',
      manual: 'Сабти дастӣ',
      unverified: 'Тасдиқнашуда',
      offlineBanner: 'Шабака нест — маълумоти кэшшуда нишон дода мешавад.',
      installApp: 'Насб кардани барнома',
      installIOS: 'Насб дар iOS',
      iosInstallTitle: 'Насб дар iPhone / iPad',
      iosInstallSteps: '1. Тугмаи «Мубодила»-ро дар Safari пахш кунед. 2. «Ба экрани асосӣ»-ро интихоб кунед.',
      noDataYet: 'Ҳоло сабт нест',
      onlineAthletes: 'Ҳоло дар шабака',
      secondsShort: 'с',
      repsShort: 'такр.',
      back: 'Бозгашт',
    },
    auth: {
      welcomeTitle: 'Бо варзишгарони воқеӣ рақобат кунед',
      welcomeSubtitle: 'Такрорҳоро тавассути камера тасдиқ кунед, бо дӯстон дар вақти воқеӣ мусобиқа гузаронед ва то лигаи Legend боло равед.',
      realCompetitionNote: 'Бе ботҳо, бе бозиҳои сохта ва бе рақамҳои бофта. Танҳо иштирокчиёни воқеии сабтиномшуда.',
      continueWithGoogle: 'Воридшавӣ тавассути Google',
      orEmail: 'ё бо почтаи электронӣ',
      signIn: 'Воридшавӣ',
      register: 'Сабти ном',
      forgotPassword: 'Рамзро фаромӯш кардед?',
      emailLabel: 'Почтаи электронӣ',
      passwordLabel: 'Рамз',
      displayNameLabel: 'Ном ва насаб',
      sendResetLink: 'Ирсоли пайванди барқарорсозӣ',
      resetSent: 'Пайванди барқарорсозии рамз ба почтаи шумо фиристода шуд.',
      backToSignIn: 'Бозгашт ба воридшавӣ',
      verifyEmailTitle: 'Почтаи электрониро тасдиқ кунед',
      verifyEmailBody: 'Барои ҳифзи рейтинг ва иштирок дар мусобиқаҳо, лутфан суроғаи почтаро тавассути пайванди фиристодашуда тасдиқ кунед.',
      resendVerification: 'Аз нав фиристодани паём',
      verificationSent: 'Паёми тасдиқ фиристода шуд.',
      refreshStatus: 'Ман почтаро тасдиқ кардам',
      emailAuthDisabledHint: 'Воридшавӣ бо email ҳоло дар Firebase Console фаъол нест (Authentication → Sign-in method → Email/Password). Ҳоло Google-ро истифода баред.',
      showPassword: 'Нишон додани рамз',
      hidePassword: 'Пинҳон кардани рамз',
      signInWithEmail: 'Воридшавӣ бо email',
      completeProfileTitle: 'Эҷоди профили варзишгар',
      completeProfileSubtitle: 'Пеш аз оғози машқҳо номи беназири корбар ва танзимоти махфиятро интихоб кунед.',
      usernameLabel: 'Номи корбар (логин)',
      usernameHint: '3–24 аломат: ҳарфҳои хурди лотинӣ, рақамҳо ва _',
      usernameTaken: 'Ин номи корбар аллакай банд аст.',
      usernameInvalid: '3–24 ҳарфи хурд, рақам ё _ истифода баред',
      ageGroupLabel: 'Гурӯҳи синну сол',
      ageAdult: 'Калонсол (18+)',
      ageYouth: 'Ҷавон (зери 18)',
      youthSafetyNote: 'Барои ҳисобҳои ҷавонон танзимоти сахттари махфият ба таври худкор фаъол мешаванд.',
      createProfileBtn: 'Эҷоди профил',
      errors: {
        generic: 'Воридшавӣ номуваффақ шуд. Маълумотро санҷида дубора кӯшиш кунед.',
        invalidCredentials: 'Email ё рамзи нодуруст.',
        invalidEmail: 'Суроғаи почтаи электрониро дуруст ворид кунед.',
        emailInUse: 'Ҳисоб бо ин email аллакай вуҷуд дорад.',
        weakPassword: 'Рамз бояд на камтар аз 6 аломат бошад.',
        tooManyRequests: 'Кӯшишҳои зиёд. Каме интизор шавед ва дубора санҷед.',
        networkFailed: 'Пайваст бо сервер нест. Интернетро санҷед.',
        popupBlocked: 'Равзанаи воридшавӣ аз ҷониби браузер баста шуд.',
      },
    },
    exercises: {
      pushups: {
        name: 'Отжимание',
        unit: 'такр.',
        shortCue: 'Бадани рост, оринҷҳо то 90°',
        instructions: [
          'Телефонро аз паҳлӯ дар сатҳи фарш гузоред, то китф, оринҷ, даст ва миён дида шаванд.',
          'То кунҷи оринҷ ≤ 95° бо нигоҳ доштани бадани рост поён фароед.',
          'Дастҳоро пурра рост кунед (≥ 155°) барои сабти такрори пурра.',
        ],
      },
      squats: {
        name: 'Нишасту хез',
        unit: 'такр.',
        shortCue: 'Рон мувозӣ бо фарш, зонуҳо рост',
        instructions: [
          'Камераро дар кунҷи 45° ё паҳлӯ гузоред, то зону ва миён дида шаванд.',
          'То кунҷи зону ≤ 100° поён нишинед.',
          'Боз пурра рост хезед (≥ 160°).',
        ],
      },
      situps: {
        name: 'Бардоштани бадан',
        unit: 'такр.',
        shortCue: 'Ҳаракати ором бе фишор ба гардан',
        instructions: [
          'Камераро аз паҳлӯи гилемча гузоред.',
          'Зонуҳоро хам карда, баданро ба пеш бардоред.',
          'Шонаҳоро дубора ба фарш баргардонед.',
        ],
      },
      planks: {
        name: 'Планка',
        unit: 'сон.',
        shortCue: 'Хатти рост аз китф то пошна',
        instructions: [
          'Камераро дар паҳлӯ дар сатҳи фарш гузоред.',
          'Хатти ростро байни китф, миён ва буҷулак нигоҳ доред.',
          'Вақт танҳо ҳангоми ҳолати дурусти бадан ҳисоб мешавад.',
        ],
      },
      pullups: {
        name: 'Турник',
        unit: 'такр.',
        shortCue: 'Манаҳ болои турник, дастҳо пурра рост',
        instructions: [
          'Камераро дар пеш ё кунҷи 45° гузоред.',
          'То кунҷи оринҷ ≤ 85° боло кашед.',
          'Дастҳоро дар поён пурра рост кунед (≥ 145°).',
        ],
      },
    },
    leagues: {
      Bronze: 'Bronze',
      Silver: 'Silver',
      Gold: 'Gold',
      Platinum: 'Platinum',
      Diamond: 'Diamond',
      Master: 'Master',
      Legend: 'Legend',
    },
    home: {
      athleteOverview: 'Нишондиҳандаҳои варзишӣ',
      greetingPrefix: 'Салом',
      greetingSub: 'Имрӯз машқ мекунем?',
      winterSeasonLabel: 'Мавсими зимистон',
      daysStreak: 'рӯз паиҳам',
      bestRecord: 'рекорд',
      duelSection: 'ДУЭЛ',
      duelTitle: 'Дуэл дар арена',
      duelSubtitle: 'Як бар як. Такрори бештар — ғалаба.',
      findOpponentBtn: 'Ёфтани рақиб',
      allModes: 'Ҳама режимҳо',
      questSection: 'МАСИРИ ХУДРО ОҒОЗ КУН',
      stageLabel: 'Марҳила',
      toQuestBtn: 'Ба масир',
      intoActionBtn: 'Ба майдон',
      trainingSection: 'МАШҚ',
      xpPerRep: 'XP/такр.',
      xpPerSec: 'XP/сон.',
      totalWord: 'ҳамагӣ',
      currentLeague: 'Лигаи ҷорӣ',
      ratingPoints: 'Рейтинг',
      verifiedReps: 'Такрорҳои тасдиқшуда',
      trainingSessions: 'Машқҳо',
      winLossRecord: 'Ғалаба / Бохт',
      weeklyProgress: 'Пешрафти ҳафта',
      toNextLeague: 'То лигаи навбатӣ',
      maxLeagueReached: 'Лигаи олӣ ба даст омад',
      startTrainingCta: 'Оғози машқ',
      enterArenaCta: 'Ворид ба Арена',
      recentMatches: 'Таърихи мусобиқаҳо',
      noMatchesYet: 'Шумо ҳоло ягон мусобиқаи рейтингӣ нагузаронидаед.',
      upcomingChallenges: 'Санҷишҳои фаъол',
      recentAchievements: 'Дастовардҳо',
      noAchievementsYet: 'Машқи аввалини тасдиқшударо анҷом диҳед.',
      friendActivity: 'Фаъолияти дӯстон',
      noFriendActivity: 'Дӯстонро илова кунед, то фаъолияти иҷозатдодаи онҳоро бинед.',
      privacyLimited: 'Аз рӯи танзимоти махфият пинҳон аст',
      achievements: {
        firstSession: 'Аввалин машқи тасдиқшуда',
        fiftyVerified: '50 такрори тасдиқшуда',
        firstMatchWin: 'Аввалин ғалаба дар Арена',
        silverPromotion: 'Баромад ба лигаи Silver',
      },
    },
    quest: {
      title: 'Масири варзишгар',
      levelShort: 'САТҲ',
      xpLabel: 'XP',
      leagueLabel: 'Лига',
      streakLabel: 'Силсила',
      checkpointLabel: 'МАРРА',
      startStageBtn: 'Оғоз',
      completedBadge: 'Анҷом ёфт',
      lockedBadge: 'Марҳилаи қаблиро анҷом диҳед',
      verifiedProgressHint: 'Такрорҳои воқеии камера ҳисоб мешаванд',
      zones: {
        meadow: 'Лагери асосӣ',
        forest: 'Қуллаи Арена',
      },
      stages: {
        1: { title: 'Оғоз: Отжимание', subtitle: '25 такрори тоза' },
        2: { title: 'Қувва: Нишасту хез', subtitle: '35 такрори чуқур' },
        3: { title: 'Устуворӣ: Планка', subtitle: '60 сония нигоҳдорӣ' },
        4: { title: 'Шикам: Бардоштани бадан', subtitle: '40 такрори дақиқ' },
        5: { title: 'Қувват: Турник', subtitle: '12 такрори пурра' },
        6: { title: 'Марра: Тобоварӣ', subtitle: '75 отжимание ҳамагӣ' },
        7: { title: 'Суръат: Нишасту хез II', subtitle: '85 такрор' },
        8: { title: 'Марказ: Шикам II', subtitle: '80 такрор' },
        9: { title: 'Қулла: Турник II', subtitle: '28 такрори турник' },
      },
    },
    training: {
      title: 'Студияи машқ',
      subtitle: 'Таҳлили маҳаллии ҳаракат тавассути MediaPipe бе ирсоли видео ба сервер.',
      cameraMode: 'Камера (MediaPipe)',
      manualMode: 'Сабти дастӣ',
      manualNotice: 'Сабтҳои дастӣ алоҳида нигоҳ дошта мешаванд ва ҳамчун тасдиқи камера ё рейтингӣ ҳисоб намешаванд.',
      instructionsTitle: 'Қоидаҳои иҷро',
      demoTitle: 'Намунаи дуруст',
      startWorkout: 'START WORKOUT',
      startCamera: 'Фаъолсозии камера ва оғоз',
      requestingCamera: 'Дархости дастрасӣ ба камера...',
      cameraReady: 'Камера фаъол аст',
      flipCamera: 'Ивази камера',
      cameraPermissionHelp: 'Агар камера баста бошад, дар танзимоти сомонаи браузер «Иҷозат ба камера»-ро фаъол кунед ва Такрор-ро пахш кунед.',
      activeWorkoutBadge: 'НАЗОРАТИ ЗИНДАИ AI',
      workoutModeLabel: 'Режими машқ',
      modes: {
        standard: { name: 'Машқи муқаррарӣ', desc: 'Шумориши тозаи такрорҳо · ×1.0 XP' },
        timed_sprint: { name: 'Спринт 60с', desc: 'Максимум такрор дар 60 сония · ×1.15 XP' },
        endurance: { name: 'Тобоварӣ 120с', desc: 'Машқи давомноки 120 сония · ×1.25 XP' },
        form_accuracy: { name: 'Дақиқии техника', desc: 'Ҳадаф техникаи ≥90% · ×1.35 XP' },
      },
      pause: 'Таваққуф',
      resume: 'Идома',
      finishSave: 'Анҷом ва сабт',
      reset: 'Аз нав',
      repsCounter: 'Такрорҳо',
      holdSeconds: 'Нигоҳдорӣ (сон)',
      sessionTimer: 'Вақтсанҷ',
      formQuality: 'Дурустии техника',
      earnedXpBanner: 'XP гирифта шуд',
      levelUpBanner: 'Сатҳи нав ба даст омад!',
      accuracyDisclaimer: 'Дақиқии камера аз равшанӣ ва кунҷ вобаста буда, 100% кафолат намедиҳад.',
      cameraPrivacyNote: 'Кадрҳо танҳо дар браузери шумо коркард мешаванд ва захира намешаванд.',
      cameraErrorPermission: 'Дастрасӣ ба камера рад карда шуд. Дар танзимоти Chrome иҷозат диҳед ва «Такрор»-ро пахш кунед.',
      cameraErrorNoDevice: 'Камера ёфт нашуд. Барои машқ камераро пайваст кунед.',
      cameraErrorBusy: 'Камера аз ҷониби барномаи дигар истифода мешавад. Онро пӯшед ва дубора кӯшиш кунед.',
      cameraErrorInsecure: 'Барои камера пайвасти бехатари HTTPS ё localhost лозим аст.',
      retryCamera: 'Такрор',
      exitFullscreen: 'Пӯшидан',
      feedback: {
        standInFrame: 'Ба кадр аз паҳлӯ пурра дохил шавед',
        positionSide: 'Барои дақиқии кунҷ ба камера паҳлӯ истед',
        goodDepth: 'Чуқурии хуб — ба боло тела диҳед',
        goLower: 'Поёнтар фароед',
        extendArms: 'Ҳолатро пурра рост кунед',
        holdStraight: 'Баданро рост нигоҳ доред',
        keepTorsoUp: 'Баданро ба пеш хам накунед',
        chinOverBar: 'Манаҳро аз турник болотар бароред',
        curlHigher: 'Баданро ба пеш баландтар бардоред',
        repCounted: 'Такрор ҳисоб шуд',
        holdPhoneStill: 'Телефонро наҷунбонед — онро устувор гузоред',
        initializingModel: 'Боргирии модели шинохти бадан...',
      },
      antiCheatStable: 'Камера устувор',
      antiCheatLocked: 'Таваққуф: телефон меҷунбад!',
      manualForm: {
        repsLabel: 'Миқдори такрорҳо / сония',
        durationLabel: 'Давомнокӣ (сония)',
        notesLabel: 'Қайд (ихтиёрӣ)',
        logManualBtn: 'Нигоҳ доштани сабти дастӣ',
      },
      summary: {
        title: 'Машқ анҷом ёфт',
        verifiedBadge: 'Тасдиқшуда тавассути камера',
        manualBadge: 'Сабти дастӣ (ғайрирейтингӣ)',
        savedSuccess: 'Машқ дар профили шумо сабт шуд.',
        startAnother: 'Машқи нав',
        aiChecking: 'Зеҳни сунъӣ кадрҳои машқро месанҷад…',
        aiApproved: 'Бо ЗС тасдиқ шуд',
        aiRejected: 'ЗС хатои иҷроро ёфт — ҳисоб нашуд',
        aiRejectedNote: 'Телефонро устувор гузоред ва машқро пурра иҷро кунед.',
        aiUnavailable: 'Санҷиши ЗС муваққатан дастрас нест (ҳимояи камера истифода шуд)',
        aiFormLabel: 'Баҳои ЗС',
        aiRepsLabel: 'Дар кадрҳои ЗС',
        aiTiltEventsLabel: 'Ҷунбиши камера',
      },
    },
    arena: {
      title: 'Аренаи рақобат',
      subtitle: 'Мусобиқаҳои 1 ба 1 танҳо байни варзишгарони воқеии сабтиномшуда.',
      architectureNote: 'Гузаришҳои ҳолат, санҷиши суръати такрорҳо ва ҳисоби рейтинг дар сервер иҷро мешаванд.',
      selectExercise: 'Навъи машқ',
      selectFormat: 'Формати мусобиқа',
      formats: {
        sprint_60: 'Спринт · 60 сония',
        endurance_120: 'Тобоварӣ · 120 сония',
        target_30: 'То 30 такрор',
      },
      findOpponent: 'Ҷустуҷӯи рақиби воқеӣ',
      quickMatch: 'Мусобиқаи зуд',
      inviteFriend: 'Даъвати дӯст',
      pendingInvites: 'Даъватномаҳои воридшуда',
      noPendingInvites: 'Ҳоло даъватномаи фаъол нест.',
      acceptInvite: 'Қабул',
      rejectInvite: 'Рад',
      searchingTitle: 'Ҷустуҷӯи рақиби воқеӣ...',
      searchingDesc: 'Интизори пайвастшавии варзишгари дигари сабтиномшуда бо ҳамин формат.',
      noBotsNotice: 'Система ҳеҷ гоҳ бот ё рақиби сохта намегузорад.',
      cancelSearch: 'Бекор кардани ҷустуҷӯ',
      waitingRoomTitle: 'Ҳуҷраи интизорӣ',
      confirmReady: 'Омодагии худро тасдиқ кунед',
      waitingForOpponentReady: 'Интизори тасдиқи рақиб...',
      readyConfirmed: 'Омодагӣ тасдиқ шуд',
      countdownTitle: 'Оғози ҳамзамон пас аз',
      liveMatchTitle: 'Мусобиқаи зинда',
      youLabel: 'Шумо',
      opponentLabel: 'Рақиб',
      timeRemaining: 'Вақти боқимонда',
      forfeitBtn: 'Қатъи пеш аз муҳлат',
      opponentReconnecting: 'Рақиб дубора пайваст мешавад (20с)...',
      reconnectingNotice: 'Барқарорсозии пайваст ба арена...',
      useCameraVerify: 'Такрорҳои камера дар вақти воқеӣ ирсол мешаванд',
      resultsTitle: 'Натиҷаи мусобиқа',
      victory: 'Ғалаба',
      defeat: 'Бохт',
      draw: 'Мусовӣ',
      ratingChange: 'Тағйири рейтинг',
      serverVerifiedLabel: 'Натиҷа аз ҷониби сервер тасдиқ шуд',
      backToArena: 'Бозгашт ба Арена',
      sendInviteToFriend: 'Даъват',
      inviteSent: 'Даъват фиристода шуд',
      noFriendsToInvite: 'Барои даъват кардан аввал дӯстонро илова кунед.',
      validationWarning: 'Сервер суръати ғайритабиии такрорҳоро рад кард.',
      duelsTab: 'Дуэлҳо',
      tournamentsTab: 'Турнирҳо',
      eventsTab: 'Чорабиниҳо',
      randomMode: 'Ҳолати тасодуфӣ',
      soloWarmup: 'Машқи омодагӣ',
      recentDuels: 'Дуэлҳои охир',
      noRecentDuels: 'Аввалин мусобиқаи 1 ба 1-ро бозӣ кун — таърих дар ин ҷо пайдо мешавад.',
      recordLabel: 'Ғалаба / Бохт',
      eloLabel: 'Рейтинги Elo',
      chooseModeTitle: 'Интихоби ҳолат',
      duelModesTitle: 'Дуэли 1 ба 1',
      soloModesTitle: 'Машқи инфиродӣ',
      variationsTitle: 'Намудҳои машқ',
      formatDescs: {
        sprint_60: 'Зиёдтарин такрор дар 60 сония',
        endurance_120: 'Тобоварӣ дар 120 сония',
        target_30: 'Касе аввал 30 такрор кунад',
      },
      inviteWaitingTitle: 'Даъват фиристода шуд',
      inviteWaitingBody: 'Интизори посухи рақиб. Метавонед бекор кунед ё рақиби дигар ҷӯед.',
      cancelInviteBtn: 'Бекор кардани даъват',
      findAnotherPlayer: 'Ёфтани бозигари дигар',
      inviteRejectedTitle: 'Даъват рад шуд',
      inviteExpiredTitle: 'Бозигар посух надод',
      matchCancelledTitle: 'Дуэл бекор шуд',
      noRatingChangeNote: 'Мусобиқа оғоз нашуд — рейтинги Elo ва омори шумо тағйир наёфт.',
      incomingDuelToast: 'Даъват ба дуэл',
    },
    rankings: {
      title: 'Рейтинг',
      subtitle: 'Ҷадвалҳо танҳо аз рӯи ҳисобҳои воқеӣ тартиб дода мешаванд.',
      rankTab: 'Ранг',
      repsTab: 'Такрор',
      guildsTab: 'Дастаҳо',
      globalTab: 'Умумӣ',
      friendsTab: 'Дӯстон',
      weeklyTab: 'Ҳафта',
      teamsTab: 'Дастаҳо',
      levelChip: 'Сатҳ',
      levelColLabel: 'САТҲ',
      todayTag: 'Имрӯз',
      youLabel: 'Шумо',
      noRepsToday: 'имрӯз ҳоло такрор нест',
      levelPrefix: 'Сатҳ.',
      friendsOnly: 'Танҳо дӯстон',
      rankCol: '#',
      athleteCol: 'Варзишгар',
      leagueCol: 'Лига',
      ratingCol: 'Рейтинг',
      recordCol: 'Ғ/Б',
      weeklyRepsCol: 'Дар ҳафта',
      emptyLeaderboard: 'Дар ин ҷадвал ҳоло натиҷаи кушодаи сабтшуда нест.',
      leagueLadderTitle: 'Зинаҳои лигаҳои рақобатӣ',
      eloStarterHint: 'Бозигарони нав бо 1000 Elo оғоз мекунанд — ин рейтинги дуэлҳои 1 ба 1 аст: ғалаба онро зиёд мекунад, бохт кам мекунад.',
      manageTeamsCta: 'Сохтан ё ҳамроҳ шудан ба даста',
    },
    friends: {
      title: 'Дӯстон, дастаҳо ва санҷишҳо',
      subtitle: 'Бо логин дӯстонро ёбед, даста созед ва дар санҷишҳои бехатар иштирок кунед.',
      searchPlaceholder: 'Логини корбар (масалан, alex_fit)',
      searchBtn: 'Ҷустуҷӯ',
      sendRequest: 'Илова ба дӯстон',
      requestSent: 'Дархост фиристода шуд',
      alreadyFriends: 'Дӯст',
      incomingRequests: 'Дархостҳои воридшуда',
      noIncomingRequests: 'Дархости нави дӯстӣ нест.',
      accept: 'Қабул',
      reject: 'Рад',
      friendsList: 'Дӯстони шумо',
      noFriendsYet: 'Шумо ҳоло дӯст илова накардаед.',
      challengeFriend: 'Мусобиқа 1v1',
      removeFriend: 'Нест кардан',
      blockUser: 'Бастан',
      reportUser: 'Шикоят',
      reportReason: 'Сабаби шикоят',
      reportDetails: 'Тафсилотро нависед (ҳадди ақал 4 аломат)',
      submitReport: 'Ирсоли шикоят',
      reportSubmitted: 'Шикоят сабт шуд.',
      teamsSection: 'Дастаҳо',
      createTeam: 'Сохтани даста',
      teamName: 'Номи даста',
      teamTag: 'Тег (2–6 ҳарфи калон)',
      teamDescription: 'Тавсиф',
      openTeam: 'Дастаи кушода',
      joinTeam: 'Ҳамроҳ шудан',
      leaveTeam: 'Тарк кардан',
      membersCount: 'узв',
      teamStatsTitle: 'Рейтинги дастаҳо',
      noTeamsYet: 'Ҳоло ягон дастаи кушода нест.',
      challengesSection: 'Санҷишҳои бехатар',
      safeCapLabel: 'Меъёри бехатари рӯзона',
      completedLabel: 'Иҷро шуд',
      communityTotalLabel: 'Саҳми умумии ҷомеа',
      youthRestrictionNote: 'Ҳисобҳои ҷавонон дар ҷустуҷӯи оммавӣ нишон дода намешаванд.',
      tabFriends: 'Дӯстон',
      tabFind: 'Ҷустуҷӯ',
      tabRequests: 'Дархостҳо',
      tabTeams: 'Дастаҳо',
      outgoingRequests: 'Фиристодашуда',
      cancelRequest: 'Бекор',
      suggestedTitle: 'Варзишгарон',
      copiedLabel: 'Нусха шуд',
      copyUsername: 'Логини ман',
      friendAcceptedTitle: 'Дархости дӯстӣ қабул шуд',
    },
    profile: {
      title: 'Профили шахсӣ',
      memberSince: 'Санаи сабт',
      signedInStatus: 'Воридшуда',
      levelTitle: 'Сатҳ',
      xpToNextLevel: 'то сатҳи',
      statsSection: 'ОМОР',
      totalRepsStat: 'Ҳамагӣ такрор',
      sessionsStat: 'Машқҳо',
      stagesClearedStat: 'Марҳилаҳо',
      bestStreakStat: 'Беҳтарин силсила',
      daysUnit: 'рӯз',
      allTimeRepsSection: 'ТАКРОРҲОИ ҲАМА ВАҚТ',
      arenaSection: 'АРЕНА',
      winsStat: 'Ғалаба',
      drawsStat: 'Мусовӣ',
      lossesStat: 'Бохт',
      disciplineRanksSection: 'РАНГ',
      placementsSection: 'ҶОЙҲО ДАР РЕЙТИНГ',
      firstPlace: 'Ҷойи 1-ум',
      top3: 'Топ-3',
      top10: 'Топ-10',
      top50: 'Топ-50',
      placementsHint: 'Аз рӯи мавқеи воқеӣ дар рейтингҳои умумӣ, ҳафтаина ва рӯзона ҳисоб мешавад.',
      athleteSection: 'КЛУБ ВА ДӮСТОН',
      guildRow: 'Даста / Клуб',
      noGuild: 'Бе даста',
      friendsRow: 'Дӯстон ва даъватҳо',
      settingsSection: 'ТАНЗИМОТ',
      soundEffects: 'Овозҳои машқ',
      winterThemeSetting: 'Фазои зимистона (барф ва чароғакҳо)',
      themeSetting: 'Мавзӯи ороиш',
      themeSavedPerAccount: 'Барои ҳар як аккаунт алоҳида нигоҳ дошта мешавад',
      themes: {
        winter: { name: 'Зимистон', desc: 'Кӯҳ, барф ва чароғак', badge: 'Мавсими зимистон' },
        sakura: { name: 'Сакура', desc: 'Тории ва гулбарг', badge: 'Шаби сакура' },
        sunset: { name: 'Ғуруб', desc: 'Канён ва шарара', badge: 'Ғуруби тиллоӣ' },
        light: { name: 'Равшан', desc: 'Реҷаи рӯзона', badge: 'Реҷаи рӯзона' },
        classic: { name: 'Классикӣ', desc: 'Минимал торик', badge: '' },
      },
      dailyReminder: 'Ёдоварии рӯзона',
      everyDayAt: 'Ҳар рӯз соати',
      dailyGoalReps: 'Ҳадафи рӯзона (такрор)',
      accountSection: 'ҲИСОБ',
      accountsTitle: 'Аккаунтҳо дар ин дастгоҳ',
      accountsSub: 'Байни профилҳо иваз шавед. Паролҳо нигоҳ дошта намешаванд.',
      switchAccountBtn: 'Иваз кардан',
      addAccountBtn: 'Ворид бо аккаунти дигар',
      removeAccountBtn: 'Нест кардан',
      activeAccountBadge: 'Фаъол',
      noSavedAccounts: 'Аккаунтҳои воридшуда дар ҳамин ҷо нишон дода мешаванд.',
      switchHintEmail: 'Аккаунт интихоб шуд — паролро ворид кунед.',
      switchHintGoogle: 'Барои интихоби аккаунт Google-ро пахш кунед.',
      providerGoogle: 'Google',
      providerEmail: 'Почта',
      signOutSub: 'Натиҷаҳои шумо дар абр нигоҳ дошта мешаванд.',
      deleteAccount: 'Нест кардани ҳисоб',
      deleteAccountSub: 'Профилро пок карда аз барнома бароед.',
      deleteConfirmTitle: 'Ҳисобро пурра нест мекунед?',
      deleteConfirmBody: 'Профил ва таърихи шумо пок мешаванд. Ин амал бекор намешавад.',
      deleteReauthError: 'Барои нест кардани ҳисоб аввал дубора ворид шавед.',
      privacySettings: 'Танзимоти махфият ва бехатарӣ',
      profileVisibility: 'Намоёнии профил',
      activityVisibility: 'Намоёнии фаъолият ба дӯстон',
      visibilityOptions: {
        public: 'Оммавӣ',
        friends: 'Танҳо дӯстон',
        private: 'Махфӣ',
      },
      languageSetting: 'Забон',
      saveSettings: 'Нигоҳ доштани танзимот',
      settingsSaved: 'Танзимоти профил нав шуд.',
      trainingHistory: 'Таърихи машқҳо',
      competitionHistory: 'Таърихи мусобиқаҳо',
      noTrainingHistory: 'Ҳоло машқ сабт нашудааст.',
      noMatchHistory: 'Ҳоло мусобиқа нест.',
      notificationsTitle: 'Огоҳиномаҳо',
      markAllRead: 'Ҳамаро хондашуда қайд кун',
      noNotifications: 'Огоҳиномаи нав нест.',
      safetyNotice: 'Шумо метавонед дар дилхоҳ вақт намоёнии профилро маҳдуд кунед ё корбарро бандед.',
    },
    offline: {
      badgeOffline: 'Офлайн',
      notSyncedStatus: 'Реҷаи офлайн (бо сервер ҳамоҳанг нашудааст)',
      pendingSyncBadge: 'Дар интизори ҳамоҳангсозӣ / Тасдиқнашуда',
      pendingSyncCount: 'Дар интизори ирсол',
      syncingNow: 'Ҳамоҳангсозии машқҳо...',
      syncComplete: 'Ҳамоҳангсозии пасзамина ба анҷом расид',
      entryCardTitle: 'Дастрасии офлайн ва машқ',
      transparentNotice: 'Воридшавии онлайн, навсозии рейтинги абрӣ ва мусобиқаҳои зиндаи 1v1 пайвастшавӣ ба интернетро талаб мекунанд.',
      enterCachedBtn: 'Ворид ба профили кэшшуда (Реҷаи офлайн)',
      cachedAccountHint: 'Профил ва таърихи машқҳои дар ин дастгоҳ захирашударо мекушояд.',
      continueGuestBtn: 'Идома дар реҷаи офлайни машқ',
      guestHint: 'Машқҳои инфиродӣ ва шумориши такрорҳо бо камераи MediaPipe 100% офлайн кор мекунанд.',
      exitOfflineBtn: 'Воридшавии онлайн',
      onlineActionRequiresNet: 'Ин амал пайвастшавӣ ба интернетро талаб мекунад.',
      arenaOfflineTitle: 'Арена дар офлайн дастнорас аст',
      arenaOfflineBody: 'Ҷустуҷӯи рақибони воқеӣ, мусобиқаҳои 1v1 ва навсозии рейтинги Elo интернетро талаб мекунанд. Барои машқи офлайн Студияро истифода баред.',
      rankingsOfflineNotice: 'Офлайн: маълумоти кэшшуда нишон дода мешавад. Рейтинги абрӣ пас аз пайвастшавӣ нав мешавад.',
      guestLabel: 'Варзишгари офлайн',
    },
    catalog: {
      variationsTitle: 'Намудҳои отжимание',
      programsTitle: 'Барномаҳои машқӣ',
      analyticsTitle: 'Таҳлили техникаи камера',
      analyticsDesc: 'Нишондиҳандаҳои устувории буғумҳо, суръат ва дақиқии камера.',
      chartsTitle: 'Нақшаҳои муфассали пешрафт',
      unlockedLabel: 'Дастрас',
      freeBadge: 'РОЙГОН',
      items: {
        diamond_pushups: {
          name: 'Отжиманиеи алмосӣ',
          desc: 'Гузоштани наздики дастҳо барои тақвияти трицепс ва сина.',
        },
        decline_pushups: {
          name: 'Отжимание аз баландӣ',
          desc: 'Пойҳо дар баландӣ барои сарбории бештар ба қисми болоии сина.',
        },
        program_4wk_foundation: {
          name: '4 ҳафта: Пояи қувват',
          desc: '4 машқ дар як ҳафта · рушди отжимание ва устувории бадан.',
        },
        program_6wk_calisthenics: {
          name: '6 ҳафта: Калистеника',
          desc: '5 машқ дар як ҳафта · турник, нишасту хез ва тобоварӣ.',
        },
        program_8wk_legend: {
          name: '8 ҳафта: Қуллаи қаҳрамон',
          desc: '5 машқ дар як ҳафта · омодагии пурра барои Арена.',
        },
      },
    },
    levels: {
      tiers: {
        novice: 'Навкор',
        contender: 'Даъвогар',
        vanguard: 'Пешсаф',
        titan: 'Титан',
        champion: 'Қаҳрамон',
        legend: 'Афсона',
      },
      levelUpTitle: 'САТҲИ НАВ!',
      levelUpBody: 'Шумо тавассути машқҳои тасдиқшуда ба сатҳи баландтар расидед.',
    },
    collectibles: {
      title: 'Арсенали аслиҳа ва таҷҳизот',
      subtitle: 'Аслиҳа ва таҷҳизоти коллексионӣ танҳо тавассути машқҳои воқеӣ ва ғалаба дар Арена кушода мешаванд.',
      neverPurchasableBadge: 'Фурӯхта намешавад · Танҳо дастовард',
      equipBtn: 'Пӯшидан',
      equippedBadge: 'Интихобшуда',
      unequipBtn: 'Баровардан',
      unlockConditionLabel: 'Шарти кушодан',
      unlockedBanner: 'Таҷҳизоти нави коллексионӣ кушода шуд!',
      filterAll: 'Ҳама',
      filterWinter: 'Зимистон',
      filterOwned: 'Аз ман',
      filterLocked: 'Пӯшида',
      winterSectionTitle: 'Артефактҳои зимистона',
      winterSectionSub: 'Бо танга ё пул фурӯхта намешаванд — танҳо дар мусобиқа ва машқҳои сахт ба даст меоянд.',
      winterViewAll: 'Ҳамаи арсенал',
      winterBadge: 'Мавсими зимистон',
      hardTaskBadge: 'Озмоиши сахт',
      emptyOwned: 'Ҳоло таҷҳизоти кушодашуда нест — машқро бо камера иҷро кунед.',
      shortTitle: 'Таҷҳизот',
      rarity: {
        common: 'Оддӣ',
        rare: 'Нодир',
        epic: 'Эпикӣ',
        legendary: 'Афсонавӣ',
      },
      slot: {
        weapon: 'Аслиҳа',
        gear: 'Таҷҳизот',
        emblem: 'Нишон',
      },
      items: {
        iron_knuckles: {
          name: 'Панҷаи оҳанин',
          desc: 'Пас аз нахустин машқи тасдиқшудаи камера сохта мешавад.',
          unlockHint: '1 машқи тасдиқшуда',
        },
        steel_grips: {
          name: 'Бандаки пӯлодӣ',
          desc: 'Бандакҳои мустаҳкам барои суръати баланди такрорҳо.',
          unlockHint: '50 такрори тасдиқшуда',
        },
        titanium_wristbands: {
          name: 'Дастбанди титанӣ',
          desc: 'Нишони устуворӣ дар давоми се рӯзи пайдарпай.',
          unlockHint: 'Силсилаи 3 рӯз',
        },
        precision_visor: {
          name: 'Айнаки дақиқӣ',
          desc: 'Барои нигоҳ доштани техникаи ≥90% дар се машқ дода мешавад.',
          unlockHint: '3 машқ бо техникаи ≥90%',
        },
        obsidian_gauntlets: {
          name: 'Дастпӯшаки обсидианӣ',
          desc: 'Мукофоти нахустин ғалабаи ростқавлона дар Арена.',
          unlockHint: '1 ғалаба дар Арена',
        },
        carbon_katana: {
          name: 'Катанаи карбонӣ',
          desc: 'Теғи сабук барои варзишгарони сатҳи 5.',
          unlockHint: 'Расидан ба сатҳи 5',
        },
        storm_halberd: {
          name: 'Табарзини тӯфон',
          desc: 'Барои панҷ ғалабаи рейтингӣ дар дуэлҳои 1v1.',
          unlockHint: '5 ғалаба дар Арена',
        },
        vanguard_shield: {
          name: 'Сипари Пешсаф',
          desc: 'Сипари марҳилаҳои масири варзишгар.',
          unlockHint: 'Анҷоми 5 марҳилаи масир',
        },
        solar_spear: {
          name: 'Найзаи офтобӣ',
          desc: 'Аслиҳаи афсонавӣ барои устодоне, ки 1500 такрорро гузаштанд.',
          unlockHint: '1500 такрори тасдиқшуда',
        },
        apex_aegis_blade: {
          name: 'Теғи Эгидаи Апекс',
          desc: 'Нишони олии PUSH-UP DUEL барои варзишгарони сатҳи 10.',
          unlockHint: 'Расидан ба сатҳи 10',
        },
        frostfang_dagger: {
          name: 'Ханҷари Дандони Ях',
          desc: 'Аз сардии сахт сохта шудааст барои ғолибони даҳ дуэл.',
          unlockHint: '10 ғалаба дар Арена',
        },
        glacial_battleaxe: {
          name: 'Табарзини Яхбандон',
          desc: 'Табарзини сангини зимистона барои техникаи ≥90% дар понздаҳ машқ.',
          unlockHint: '15 машқ бо техникаи ≥90%',
        },
        winter_aegis_shield: {
          name: 'Сипари Зимистони Абадӣ',
          desc: 'Сипари интизоми оҳанин: чордаҳ рӯз пайдарпай машқ бе таваққуф.',
          unlockHint: 'Силсилаи 14 рӯз',
        },
        borealis_spear: {
          name: 'Найзаи Шафақи Шимолӣ',
          desc: 'Найзаи афсонавӣ барои устодоне, ки 3500 такрори тасдиқшуда доранд.',
          unlockHint: '3500 такрори тасдиқшуда',
        },
        cryo_crown_emblem: {
          name: 'Тоҷи Яхини Абадӣ',
          desc: 'Нишони олии қаҳрамони зимистон барои бисту панҷ ғалаба дар Арена.',
          unlockHint: '25 ғалаба дар Арена',
        },
        permafrost_gauntlets: {
          name: 'Дастпӯшаки Яхини Абадӣ',
          desc: 'Реликвияи зимистона барои собиқадорони сатҳи 15.',
          unlockHint: 'Расидан ба сатҳи 15',
        },
      },
    },
    competitions: {
      tournamentsTitle: 'Мусобиқаҳо ва чорабиниҳо',
      dailyEvent: 'Спринти рӯзона',
      weeklyEvent: 'Ҷоми ҳафтаина',
      seasonalEvent: 'Чемпионати мавсимӣ',
      teamCupEvent: 'Ҷоми дастаҳо',
      viewProfileBtn: 'Профили варзишгар',
      privateProfileMsg: 'Ин варзишгар профили худро пинҳон кардааст.',
      noEventLeaders: 'Дар ин мусобиқа ҳоло иштирокчӣ сабт нашудааст.',
      seasonLabel: 'Мавсим',
      eloCupEvent: 'Ҷоми арена',
      squatBlitzEvent: 'Блици приседания',
      endsInLabel: 'Боқимонда',
      targetLabel: 'Ҳадаф',
      yourStanding: 'Ҷойи ту',
      toNextRank: 'то ҷойи боло',
      participantsLabel: 'иштирокчӣ',
      joinChallenge: 'Оғоз',
      eloUnit: 'Elo',
      hoursShort: 'с',
      minsShort: 'д',
      daysShort: 'р',
      noPositionYet: 'Барои ворид шудан ба ҷадвал машқи камераро иҷро кун.',
      podiumTitle: 'Пешсафон',
    },
    missions: {
      title: 'Вазифаҳо ва ҳадафҳо',
      subtitle: 'Вазифаҳоро бо тасдиқи камера иҷро кунед ва XP-и иловагӣ гиред.',
      items: {
        daily_goal: { name: 'Меъёри рӯзона', desc: 'Ба ҳадафи рӯзонаи такрорҳои тасдиқшуда расед' },
        form_trial: { name: 'Санҷиши техника', desc: '3 машқро бо техникаи ≥90% анҷом диҳед' },
        weekly_volume: { name: 'Ҳаҷми ҳафтаина', desc: 'Дар як ҳафта 200 такрори тасдиқшуда ҷамъ кунед' },
        streak_7: { name: 'Силсилаи оҳанин', desc: '7 рӯз пайдарпай машқ кунед' },
        pushup_mastery: { name: 'Устоди отжимание', desc: '250 отжиманиеи тасдиқшуда анҷом диҳед' },
        arena_champion: { name: 'Қаҳрамони Арена', desc: 'Дар 5 дуэли 1v1 ғалаба кунед' },
        quest_trailblazer: { name: 'Пешрав дар масир', desc: '5 марҳилаи Масири варзишгарро анҷом диҳед' },
      },
    },
    hero3d: {
      title: 'Қаҳрамони 3D',
      shortTitle: '3D-қаҳрамон',
      subtitle: 'Либос, зиреҳ, силоҳ ва ҷоизаҳои гардон натиҷаи воқеии шуморо нишон медиҳанд.',
      openBtn: 'Кушодани 3D',
      armorTierLabel: 'Сатҳи зиреҳ',
      armorTiers: ['Стритвир', 'Варзишгар', 'Ҷанговар', 'Авангард', 'Афсона'],
      equippedLabel: 'Пӯшидашуда',
      noWeaponEquipped: 'Асосӣ',
      gearSwitcherTitle: 'Дар қаҳрамон пӯшидан',
      manageArmoryBtn: 'Тамоми арсенал',
      orbitTitle: 'Дастовардҳои гардон',
      orbitLabels: {
        reps: 'Такрорҳо',
        level: 'Сатҳ',
        wins: 'Ғалабаҳо',
        streak: 'Силсила',
        quest: 'Марҳила',
        winter: 'Зимистон',
      },
      controls: {
        camFront: 'Аз пеш',
        camQuarter: '3/4',
        camBack: 'Пушт',
        camWeapon: 'Силоҳ',
        autoSpin: 'Гардиш',
        pauseSpin: 'Ист',
        showControls: 'Идора',
        hideControls: 'Пинҳон',
        dragHint: 'Барои дидан 360° гардонед',
        webglFallback: 'Намоиши 3D дар ин дастгоҳ дастрас нест.',
      },
    },
  },
};
