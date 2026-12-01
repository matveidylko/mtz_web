export const CHAT_FACTS = {
  "ru": {
    "facts": {
      "purpose": "Автономный VR-тренажёр для демонстрации, изучения устройства и симуляции работы трактора МТЗ 82.1. Заменяет перевозку натурного образца на выставки и даёт безопасное первичное обучение.",
      "format": "Работает автономно на Oculus Quest 2 (Android APK), без ПК, серверов и интернета. У ИИ-ассистента есть офлайн-контур.",
      "locations": "12 локаций: главное меню (ангар), история и ТТХ, сборочный цех, внешнее устройство, внутреннее устройство, кабина, техническое обслуживание, работа в поле, свободное вождение, езда с прицепом, уборка снега, покос травы.",
      "equipment": "4 агрегата: плуг (деформация почвы), отвал (уборка снега по карте высот), прицеп (ConfigurableJoint и 4 WheelCollider), роторная косилка (GPU-инстансинг травы).",
      "engine": "ДВС Д-243, 81 л.с., полный привод 4×4, бак 130 л, диапазон 1000–2100 об/мин, нелинейная кривая момента, КПП Low/High, передачи + N/R, заглохание, торможение двигателем, перегазовка, температура и расход топлива.",
      "chassis": "Пружины и демпферы, ход подвески, прижимная сила, смещённый центр масс, геометрия Аккермана, предел поворота 28°, двуручный хват руля.",
      "vr": "XR Interaction Toolkit и OpenXR: реалистичный хват, позиционирование пальцев, рычаги, тумблеры, ключ зажигания, свеча ЭФП, вибрация кабины, приборы с динамической индикацией.",
      "ai": "ИИ-ассистент: локальная база знаний, затем OpenRouter (google/gemma-4-26b-a4b-it:free), затем офлайн-fallback. Android STT/TTS, push-to-talk, 3D-аватар «Мисс Спид», режимы «Кабина» и «Музей», контекст телеметрии.",
      "testing": "При тестировании APK найдено и исправлено 13 дефектов: инициализация XR, TextMeshPro, коллайдеры, анимация сборки, направление руля, диапазоны Low/High, деформация прицепа, снег, трава, рельеф пашни, провайдер ИИ. Целевой порог 72 FPS достигнут.",
      "team": "Авторы: Дылько Матвей Алексеевич и Петлицкий Кирилл Вадимович, учащиеся Национального детского технопарка (Минск). Руководители: Ильясова М. С., Прудник А. М., Коркин Л. Р.",
      "stack": "Unity, C#, Blender, Visual Studio, Adobe Illustrator, XR Interaction Toolkit, OpenXR, Oculus Quest 2, OpenRouter, Android STT/TTS.",
      "site": "Этот сайт — визитка проекта: 3D-модель в браузере, описание локаций и технологий, журнал испытаний, команда, FAQ и демонстрационный чат."
    },
    "answers": [
      {
        "keywords": [
          "цель",
          "назначение",
          "задача",
          "зачем",
          "проект"
        ],
        "answer": "Цель проекта — автономная VR-среда, в которой можно демонстрировать МТЗ 82.1, изучать его устройство и отрабатывать рабочие сценарии. Это снижает зависимость показа от перевозки натурной техники и объединяет экспозицию, обучение и симуляцию."
      },
      {
        "keywords": [
          "актуальность",
          "проблема",
          "выставка",
          "логистика",
          "затрат"
        ],
        "answer": "Крупногабаритную технику дорого и сложно перевозить, хранить и обслуживать на выставках. VR-модель показывает трактор и рабочие процессы в автономном шлеме и подходит для первичного безопасного знакомства с техникой."
      },
      {
        "keywords": [
          "аналог",
          "сравнение",
          "конкурент",
          "farming",
          "harvest",
          "cm labs",
          "razum"
        ],
        "answer": "Farming Simulator VR, Harvest Simulator VR и VR Tractor Farming — игровые симуляторы. CM Labs и кабинный тренажёр BELARUS-3522 от razum.by — профессиональные и дорогие системы. Проект объединяет демонстрацию, обучение и симуляцию в одном автономном шлеме."
      },
      {
        "keywords": [
          "quest",
          "шлем",
          "oculus",
          "автоном",
          "компьютер",
          "интернет"
        ],
        "answer": "Проект рассчитан на автономный Oculus Quest 2. Приложение не требует ПК и постоянного интернета; ИИ-ассистент имеет локальный офлайн-контур. Целевой порог производительности — 72 FPS."
      },
      {
        "keywords": [
          "локац",
          "режим",
          "сценар",
          "сколько",
          "12"
        ],
        "answer": "В проекте 12 локаций: главное меню, история и ТТХ, сборочный цех, внешнее устройство, внутреннее устройство, кабина, техническое обслуживание, работа в поле, свободное вождение, езда с прицепом, уборка снега и покос травы."
      },
      {
        "keywords": [
          "двигател",
          "двс",
          "д-243",
          "лошад",
          "81",
          "оборот",
          "момент",
          "ттх",
          "характеристик",
          "бак",
          "130",
          "4x4",
          "4×4"
        ],
        "answer": "В модели используется ДВС Д-243 мощностью 81 л. с., полный привод 4×4 и бак объёмом 130 л. Реализованы нелинейная кривая крутящего момента, диапазон 1000–2100 об/мин, контроль температуры и расхода топлива."
      },
      {
        "keywords": [
          "кпп",
          "коробк",
          "передач",
          "low",
          "high",
          "заглох",
          "перегаз",
          "торможен"
        ],
        "answer": "Трансмиссия имеет диапазоны Low и High. Учитываются переключение передач, торможение двигателем, перегазовка и заглохание. Запуск — ключом зажигания со свечой ЭФП и блокировкой при включённой передаче."
      },
      {
        "keywords": [
          "подвес",
          "рулев",
          "аккерман",
          "поворот",
          "28",
          "демпфер",
          "пружин"
        ],
        "answer": "В физике шасси учитываются пружины и демпферы, прижимная сила и смещённый центр масс. Рулевое управление использует геометрию Аккермана с предельным углом 28°."
      },
      {
        "keywords": [
          "прицеп",
          "сцепк",
          "дышл",
          "инерц",
          "занос",
          "wheelcollider"
        ],
        "answer": "Прицеп соединяется с трактором через ConfigurableJoint. Учитываются инерция, занос и торможение; колёса — четыре WheelCollider с кривыми трения, дышло визуализируется через LineRenderer."
      },
      {
        "keywords": [
          "снег",
          "отвал",
          "уборк",
          "лед"
        ],
        "answer": "Уборка снега использует передний отвал и карту высот с blur. Сугробы деформируются в реальном времени, на обледенелом покрытии снижено сцепление, шейдер адаптирован под Single Pass Instanced."
      },
      {
        "keywords": [
          "трава",
          "косил",
          "покос",
          "валок",
          "gpu"
        ],
        "answer": "Покос выполняет навесная роторная косилка. Трава обрабатывается на GPU: DrawMeshInstancedIndirect, compute shader, frustum culling и LOD; после скашивания формируется валок."
      },
      {
        "keywords": [
          "плуг",
          "вспаш",
          "почв",
          "борозд",
          "пашн"
        ],
        "answer": "В работе в поле трактор агрегатируется с плугом: формируется борозда с валиками по краям, меняется текстура почвы. Правки ландшафта выполняются не чаще чем раз в 0,5 м, поле восстанавливается при выходе."
      },
      {
        "keywords": [
          "ии",
          "искусствен",
          "ассистент",
          "спид",
          "openrouter",
          "аватар"
        ],
        "answer": "ИИ-ассистент работает в три контура: локальная база знаний, облачная модель через OpenRouter и офлайн-fallback. Аватар «Мисс Спид» использует Android STT/TTS, push-to-talk и контекст телеметрии трактора."
      },
      {
        "keywords": [
          "голос",
          "stt",
          "tts",
          "микрофон",
          "push",
          "talk"
        ],
        "answer": "Голосовой ввод и вывод выполнены на нативных Android STT/TTS. Диалог активируется push-to-talk, ассистент работает в режимах «Кабина» и «Музей»."
      },
      {
        "keywords": [
          "то",
          "обслужив",
          "чек",
          "шины",
          "масло",
          "жидкост",
          "манометр",
          "щетк"
        ],
        "answer": "В локации ТО есть чек-лист предвыездного осмотра: давление в шинах, чистота, протечки, топливо, масло, крепления. Инструменты — щётка, ключ и манометр; ИИ контролирует последовательность."
      },
      {
        "keywords": [
          "запуск",
          "завод",
          "зажиган",
          "эфп",
          "ключ",
          "блокировк"
        ],
        "answer": "Запуск двигателя выполняется ключом зажигания и свечой ЭФП. Предусмотрена блокировка запуска при включённой передаче и более длительный холодный пуск."
      },
      {
        "keywords": [
          "команд",
          "автор",
          "матвей",
          "дылько",
          "кирилл",
          "петлиц",
          "руковод",
          "ильясов",
          "прудник",
          "коркин",
          "авторы"
        ],
        "answer": "Авторы — учащиеся Национального детского технопарка Дылько Матвей Алексеевич и Петлицкий Кирилл Вадимович. Руководители — Ильясова Мария Сергеевна, Прудник Александр Михайлович и Коркин Леонид Романович."
      },
      {
        "keywords": [
          "тестирован",
          "провер",
          "fps",
          "производительност",
          "дефект",
          "баг"
        ],
        "answer": "При тестировании APK нашли и исправили 13 дефектов: от инициализации XR и TextMeshPro до руля, диапазонов КПП, прицепа, снега, травы и провайдера ИИ. После оптимизации достигнут целевой порог 72 FPS."
      },
      {
        "keywords": [
          "перспектив",
          "будущ",
          "развит",
          "план"
        ],
        "answer": "Развитие: сценарии нештатных поломок, сложные ремонтные процедуры, коммунально-строительные задачи, новые модели МТЗ и сетевая платформа коллективного обучения."
      },
      {
        "keywords": [
          "стек",
          "технолог",
          "unity",
          "blender",
          "c#",
          "openxr",
          "illustrator"
        ],
        "answer": "Стек: Unity, C#, Blender, Visual Studio, Adobe Illustrator, XR Interaction Toolkit, OpenXR, Oculus Quest 2, OpenRouter, Android STT/TTS."
      },
      {
        "keywords": [
          "кабина",
          "прибор",
          "руль",
          "рычаг",
          "тумблер",
          "контроллер",
          "вибрац"
        ],
        "answer": "В кабине — приборы с динамической индикацией и органы управления. Через XR Interaction Toolkit реализованы хват руля, рычаги, тумблеры, ключ зажигания, позиционирование пальцев и вибрация кабины."
      },
      {
        "keywords": [
          "цвет",
          "красн",
          "син",
          "окраск",
          "историческ"
        ],
        "answer": "В проекте предусмотрены два варианта окраски: красный — современный, синий — исторический. Цвет переключается в панели управления 3D-вьюера на этой странице; там же можно вращать модель, менять ракурс, включать автоповорот и делать скриншот."
      },
      {
        "keywords": [
          "примен",
          "образован",
          "профориент",
          "экспозиц",
          "выставк",
          "музей"
        ],
        "answer": "VR-модель может применяться на выставках и в образовательной среде, а также для профориентационного знакомства с машиностроением. Виртуальная экспозиция позволяет изучать внешний вид, устройство и рабочие сценарии трактора без транспортировки натурного образца."
      }
    ]
  },
  "en": {
    "facts": {
      "purpose": "A standalone VR trainer for demonstrating, studying the anatomy of and simulating the operation of the MTZ 82.1 tractor. It replaces transporting the real machine to exhibitions and provides safe introductory training.",
      "format": "Runs standalone on the Oculus Quest 2 (Android APK), without a PC, servers or internet. The AI assistant has an offline tier.",
      "locations": "12 locations: main menu (hangar), history and specifications, assembly shop, exterior anatomy, interior anatomy, cabin, maintenance, field work, free driving, driving with a trailer, snow clearing, grass mowing.",
      "equipment": "4 attachments: plough (soil deformation), snow blade (snow clearing via a height map), trailer (ConfigurableJoint and 4 WheelColliders), rotary mower (GPU grass instancing).",
      "engine": "D-243 diesel engine, 81 hp, 4×4 drivetrain, 130 L fuel tank, 1000–2100 rpm range, non-linear torque curve, Low/High gearbox, gears + N/R, stalling, engine braking, rev-matching, temperature and fuel consumption.",
      "chassis": "Springs and dampers, suspension travel, downforce, lowered centre of mass, Ackermann steering geometry, 28° steering limit, two-handed wheel grip.",
      "vr": "XR Interaction Toolkit and OpenXR: realistic grip, finger positioning, levers, switches, ignition key, glow plug, cabin vibration, instruments with dynamic readouts.",
      "ai": "AI assistant: local knowledge base, then OpenRouter (google/gemma-4-26b-a4b-it:free), then an offline fallback. Android STT/TTS, push-to-talk, the 'Miss Speed' 3D avatar, 'Cabin' and 'Museum' modes, telemetry context.",
      "testing": "13 defects were found and fixed while testing the APK: XR initialisation, TextMeshPro, colliders, assembly animation, steering direction, Low/High ranges, trailer deformation, snow, grass, ploughing terrain, AI provider. The target 72 FPS was reached.",
      "team": "Authors: Matvey Dylko and Kirill Petlitsky, students of the National Children's Technopark (Minsk). Mentors: Maria Ilyasova, Alexander Prudnik, Leonid Korkin.",
      "stack": "Unity, C#, Blender, Visual Studio, Adobe Illustrator, XR Interaction Toolkit, OpenXR, Oculus Quest 2, OpenRouter, Android STT/TTS.",
      "site": "This website is the project's business card: a 3D model in the browser, descriptions of the locations and technology, a testing log, the team, an FAQ and a demo chat."
    },
    "answers": [
      {
        "keywords": [
          "goal",
          "purpose",
          "task",
          "why",
          "project"
        ],
        "answer": "The goal is a standalone VR environment for demonstrating the MTZ 82.1, studying its anatomy and practising work scenarios. It removes the need to transport the real machine and combines exhibition, training and simulation."
      },
      {
        "keywords": [
          "relevance",
          "problem",
          "exhibition",
          "logistics",
          "cost"
        ],
        "answer": "Large machines are expensive and difficult to transport, store and maintain at exhibitions. The VR model shows the tractor and its workflows on a standalone headset and is suitable for a safe first introduction to the machine."
      },
      {
        "keywords": [
          "analog",
          "comparison",
          "competitor",
          "farming",
          "harvest",
          "cm labs",
          "razum"
        ],
        "answer": "Farming Simulator VR, Harvest Simulator VR and VR Tractor Farming are game simulators. CM Labs and the BELARUS-3522 cabin simulator from razum.by are professional, expensive systems. The project combines demonstration, training and simulation in one standalone headset."
      },
      {
        "keywords": [
          "quest",
          "headset",
          "oculus",
          "standalone",
          "computer",
          "internet"
        ],
        "answer": "The project targets the standalone Oculus Quest 2. It needs no PC and no permanent internet connection; the AI assistant has a local offline tier. The target performance is 72 FPS."
      },
      {
        "keywords": [
          "location",
          "mode",
          "scenario",
          "number",
          "12"
        ],
        "answer": "The project has 12 locations: main menu, history and specifications, assembly shop, exterior anatomy, interior anatomy, cabin, maintenance, field work, free driving, driving with a trailer, snow clearing and grass mowing."
      },
      {
        "keywords": [
          "engine",
          "d-243",
          "horsepower",
          "81",
          "rpm",
          "torque",
          "specs",
          "specifications",
          "tank",
          "130",
          "4x4",
          "4wd"
        ],
        "answer": "The model uses a D-243 diesel engine rated at 81 hp, a 4×4 drivetrain and a 130 L fuel tank. It implements a non-linear torque curve, a 1000–2100 rpm range, and temperature and fuel consumption control."
      },
      {
        "keywords": [
          "gearbox",
          "gear",
          "low",
          "high",
          "stall",
          "rev",
          "brake"
        ],
        "answer": "The transmission has Low and High ranges. Gear shifting, engine braking, rev-matching and stalling are simulated. The engine starts with the ignition key and glow plug and is blocked when a gear is engaged."
      },
      {
        "keywords": [
          "suspension",
          "steering",
          "ackermann",
          "turn",
          "28",
          "damper",
          "spring"
        ],
        "answer": "The chassis physics accounts for springs and dampers, downforce and a lowered centre of mass. Steering uses Ackermann geometry with a 28° limit."
      },
      {
        "keywords": [
          "trailer",
          "hitch",
          "drawbar",
          "inertia",
          "skid",
          "wheelcollider"
        ],
        "answer": "The trailer connects to the tractor through a ConfigurableJoint. Inertia, skidding and braking are simulated; the wheels are four WheelColliders with friction curves, and the drawbar is drawn with a LineRenderer."
      },
      {
        "keywords": [
          "snow",
          "blade",
          "clearing",
          "ice"
        ],
        "answer": "Snow clearing uses a front blade and a blurred height map. Snowdrifts deform in real time, grip is reduced on icy surfaces, and the shader is adapted for Single Pass Instanced."
      },
      {
        "keywords": [
          "grass",
          "mower",
          "mowing",
          "windrow",
          "gpu"
        ],
        "answer": "Mowing is done by the mounted rotary mower. Grass is processed on the GPU: DrawMeshInstancedIndirect, a compute shader, frustum culling and LOD; a windrow forms after cutting."
      },
      {
        "keywords": [
          "plough",
          "plowing",
          "soil",
          "furrow",
          "field"
        ],
        "answer": "In field work the tractor is coupled to a plough: a furrow with ridges forms along the edges and the soil texture changes. Terrain edits happen no more than every 0.5 m, and the field is restored on exit."
      },
      {
        "keywords": [
          "ai",
          "assistant",
          "speed",
          "openrouter",
          "avatar"
        ],
        "answer": "The AI assistant works in three tiers: a local knowledge base, a cloud model via OpenRouter and an offline fallback. The 'Miss Speed' avatar uses Android STT/TTS, push-to-talk and the tractor telemetry context."
      },
      {
        "keywords": [
          "voice",
          "stt",
          "tts",
          "microphone",
          "push",
          "talk"
        ],
        "answer": "Voice input and output use native Android STT/TTS. The dialogue is activated with push-to-talk, and the assistant works in 'Cabin' and 'Museum' modes."
      },
      {
        "keywords": [
          "maintenance",
          "checklist",
          "tyres",
          "oil",
          "fluid",
          "gauge",
          "brush"
        ],
        "answer": "The maintenance location has a pre-departure checklist: tyre pressure, cleanliness, leaks, fuel, oil and fasteners. The tools are a brush, a wrench and a pressure gauge; the AI checks the order of operations."
      },
      {
        "keywords": [
          "start",
          "ignition",
          "glow",
          "key",
          "block"
        ],
        "answer": "The engine is started with the ignition key and glow plug. Starting is blocked when a gear is engaged, and a cold start takes longer."
      },
      {
        "keywords": [
          "team",
          "author",
          "matvey",
          "dylko",
          "kirill",
          "petlitsky",
          "mentor",
          "ilyasova",
          "prudnik",
          "korkin",
          "authors"
        ],
        "answer": "The authors are Matvey Dylko and Kirill Petlitsky, students of the National Children's Technopark. The mentors are Maria Ilyasova, Alexander Prudnik and Leonid Korkin."
      },
      {
        "keywords": [
          "testing",
          "check",
          "fps",
          "performance",
          "defect",
          "bug"
        ],
        "answer": "Testing the APK revealed and fixed 13 defects, from XR initialisation and TextMeshPro to the steering wheel, gearbox ranges, trailer, snow, grass and the AI provider. After optimisation the target 72 FPS was reached."
      },
      {
        "keywords": [
          "future",
          "roadmap",
          "plan",
          "development"
        ],
        "answer": "The roadmap includes emergency breakdown scenarios, complex repair procedures, municipal and construction tasks, new MTZ models and a networked collaborative learning platform."
      },
      {
        "keywords": [
          "stack",
          "technology",
          "unity",
          "blender",
          "c#",
          "openxr",
          "illustrator"
        ],
        "answer": "The stack: Unity, C#, Blender, Visual Studio, Adobe Illustrator, XR Interaction Toolkit, OpenXR, Oculus Quest 2, OpenRouter, Android STT/TTS."
      },
      {
        "keywords": [
          "cabin",
          "dashboard",
          "wheel",
          "lever",
          "switch",
          "controller",
          "vibration"
        ],
        "answer": "The cabin has instruments with dynamic readouts and physical controls. XR Interaction Toolkit implements wheel grip, levers, switches, the ignition key, finger positioning and cabin vibration."
      },
      {
        "keywords": [
          "colour",
          "color",
          "red",
          "blue",
          "paint",
          "historical"
        ],
        "answer": "The project ships with two paint schemes: red — the modern one, blue — the historical one. The colour is switched in the 3D viewer controls on this page; there you can also rotate the model, change the angle, enable auto-rotation and take a screenshot."
      },
      {
        "keywords": [
          "use",
          "application",
          "education",
          "career",
          "orientation",
          "exhibition",
          "museum",
          "showcase"
        ],
        "answer": "The VR model can be used at exhibitions and in education, and for career orientation in mechanical engineering. The virtual exhibit lets visitors study the tractor's look, anatomy and work scenarios without transporting the real machine."
      }
    ]
  }
};
