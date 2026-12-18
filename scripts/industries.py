"""Yahoo Finance industry names -> [Russian, Kazakh]. Missing ones are machine-translated or shown in English."""
_RAW = """
Advertising Agencies|Рекламные агентства|Жарнама агенттіктері
Aerospace & Defense|Аэрокосмос и оборона|Аэроғарыш және қорғаныс
Apparel Manufacturing|Производство одежды|Киім өндірісі
Apparel Retail|Розничная торговля одеждой|Киім бөлшек саудасы
Asset Management|Управление активами|Активтерді басқару
Auto & Truck Dealerships|Автодилеры|Автодилерлер
Auto Manufacturers|Автопроизводители|Автоөндірушілер
Auto Parts|Автозапчасти|Автобөлшектер
Banks - Diversified|Банки, крупные|Банктер, ірі
Banks - Regional|Региональные банки|Аймақтық банктер
Beverages - Non-Alcoholic|Безалкогольные напитки|Алкогольсіз сусындар
Beverages - Brewers|Пивоварение|Сыра қайнату
Beverages - Wineries & Distilleries|Вино и крепкий алкоголь|Шарап және спирт ішімдіктері
Biotechnology|Биотехнологии|Биотехнологиялар
Broadcasting|Теле- и радиовещание|Теле- және радиохабар
Building Materials|Стройматериалы|Құрылыс материалдары
Building Products & Equipment|Стройпродукция и оборудование|Құрылыс өнімдері мен жабдықтары
Capital Markets|Рынки капитала (брокеры, инвестбанки)|Капитал нарықтары (брокерлер, инвестбанктер)
Chemicals|Химия|Химия
Communication Equipment|Телеком-оборудование|Байланыс жабдықтары
Computer Hardware|Компьютерное оборудование|Компьютер жабдықтары
Confectioners|Кондитерские изделия|Кондитерлік өнімдер
Conglomerates|Конгломераты|Конгломераттар
Consulting Services|Консалтинг|Консалтинг
Consumer Electronics|Бытовая электроника|Тұрмыстық электроника
Copper|Медь|Мыс
Credit Services|Кредитные услуги, платежи|Несие қызметтері, төлемдер
Department Stores|Универмаги|Әмбебап дүкендер
Diagnostics & Research|Диагностика и исследования|Диагностика және зерттеулер
Discount Stores|Дисконт-магазины|Дисконт дүкендер
Drug Manufacturers - General|Фармацевтика, крупные|Фармацевтика, ірі
Drug Manufacturers - Specialty & Generic|Фармацевтика, специализированная и дженерики|Фармацевтика, арнайы және дженериктер
Electrical Equipment & Parts|Электрооборудование|Электр жабдықтары
Electronic Components|Электронные компоненты|Электрондық компоненттер
Electronic Gaming & Multimedia|Видеоигры и мультимедиа|Бейне ойындар және мультимедиа
Electronics & Computer Distribution|Дистрибуция электроники|Электроника дистрибуциясы
Engineering & Construction|Инжиниринг и строительство|Инжиниринг және құрылыс
Entertainment|Развлечения|Ойын-сауық
Farm & Heavy Construction Machinery|Сельхоз- и строительная техника|Ауыл шаруашылығы және құрылыс техникасы
Financial Conglomerates|Финансовые конгломераты|Қаржы конгломераттары
Financial Data & Stock Exchanges|Биржи и финансовые данные|Биржалар және қаржы деректері
Food Distribution|Дистрибуция продуктов|Азық-түлік дистрибуциясы
Footwear & Accessories|Обувь и аксессуары|Аяқ киім және аксессуарлар
Furnishings, Fixtures & Appliances|Мебель и бытовая техника|Жиһаз және тұрмыстық техника
Gold|Золото|Алтын
Health Information Services|Медицинские IT-сервисы|Медициналық IT қызметтері
Healthcare Plans|Медицинское страхование|Медициналық сақтандыру
Home Improvement Retail|Товары для дома и ремонта|Үй және жөндеу тауарлары
Household & Personal Products|Товары для дома и личной гигиены|Үй және жеке гигиена тауарлары
Industrial Distribution|Промышленная дистрибуция|Өнеркәсіптік дистрибуция
Information Technology Services|IT-услуги|IT қызметтері
Insurance - Diversified|Страхование, диверсифицированное|Сақтандыру, әртараптандырылған
Insurance - Life|Страхование жизни|Өмірді сақтандыру
Insurance - Property & Casualty|Страхование имущества|Мүлікті сақтандыру
Insurance Brokers|Страховые брокеры|Сақтандыру брокерлері
Integrated Freight & Logistics|Грузоперевозки и логистика|Жүк тасымалы және логистика
Internet Content & Information|Интернет-сервисы и контент|Интернет қызметтері және контент
Internet Retail|Интернет-торговля|Интернет-сауда
Leisure|Досуг и отдых|Демалыс
Lodging|Гостиницы|Қонақүйлер
Marine Shipping|Морские перевозки|Теңіз тасымалы
Medical Care Facilities|Клиники и больницы|Клиникалар мен ауруханалар
Medical Devices|Медицинские устройства|Медициналық құрылғылар
Medical Distribution|Медицинская дистрибуция|Медициналық дистрибуция
Medical Instruments & Supplies|Медицинские инструменты и расходники|Медициналық құралдар мен шығын материалдары
Metal Fabrication|Металлообработка|Металл өңдеу
Oil & Gas E&P|Добыча нефти и газа|Мұнай мен газ өндіру
Oil & Gas Equipment & Services|Нефтесервис|Мұнай сервисі
Oil & Gas Integrated|Нефтегаз, интегрированные|Мұнай-газ, интеграцияланған
Oil & Gas Midstream|Трубопроводы и хранение нефти и газа|Мұнай-газ құбырлары және сақтау
Oil & Gas Refining & Marketing|Нефтепереработка|Мұнай өңдеу
Other Industrial Metals & Mining|Металлы и добыча|Металдар және тау-кен өндірісі
Other Precious Metals & Mining|Драгметаллы|Бағалы металдар
Packaged Foods|Продукты питания|Азық-түлік өнімдері
Personal Services|Бытовые услуги|Тұрмыстық қызметтер
Pollution & Treatment Controls|Экология и очистка|Экология және тазарту
REIT - Healthcare Facilities|REIT: медицинская недвижимость|REIT: медициналық жылжымайтын мүлік
REIT - Hotel & Motel|REIT: гостиницы|REIT: қонақүйлер
REIT - Industrial|REIT: склады и промышленность|REIT: қоймалар және өнеркәсіп
REIT - Residential|REIT: жилая недвижимость|REIT: тұрғын үй
REIT - Retail|REIT: торговая недвижимость|REIT: сауда жылжымайтын мүлкі
REIT - Specialty|REIT: специальная недвижимость|REIT: арнайы жылжымайтын мүлік
REIT - Office|REIT: офисы|REIT: кеңселер
Railroads|Железные дороги|Темір жолдар
Real Estate Services|Услуги в недвижимости|Жылжымайтын мүлік қызметтері
Rental & Leasing Services|Аренда и лизинг|Жалға беру және лизинг
Resorts & Casinos|Курорты и казино|Курорттар және казино
Restaurants|Рестораны|Мейрамханалар
Scientific & Technical Instruments|Научные и технические приборы|Ғылыми және техникалық құралдар
Security & Protection Services|Безопасность и охрана|Қауіпсіздік және күзет
Semiconductor Equipment & Materials|Оборудование для чипов|Чип өндіру жабдықтары
Semiconductors|Полупроводники (чипы)|Жартылай өткізгіштер (чиптер)
Software - Application|ПО: приложения|БҚ: қосымшалар
Software - Infrastructure|ПО: инфраструктура|БҚ: инфрақұрылым
Solar|Солнечная энергетика|Күн энергетикасы
Specialty Business Services|Бизнес-услуги|Бизнес қызметтері
Specialty Chemicals|Специальная химия|Арнайы химия
Specialty Industrial Machinery|Промышленное оборудование|Өнеркәсіптік жабдықтар
Specialty Retail|Специализированная розница|Арнайы бөлшек сауда
Staffing & Employment Services|Кадровые услуги|Кадр қызметтері
Steel|Сталь|Болат
Telecom Services|Телеком-услуги|Телеком қызметтері
Tobacco|Табак|Темекі
Travel Services|Туризм|Туризм
Trucking|Автоперевозки|Автокөлік тасымалы
Uranium|Уран|Уран
Utilities - Diversified|Коммунальные, диверсифицированные|Коммуналдық, әртараптандырылған
Utilities - Independent Power Producers|Независимые производители электроэнергии|Тәуелсіз электр өндірушілер
Utilities - Regulated Electric|Электроэнергетика|Электр энергетикасы
Utilities - Regulated Gas|Газоснабжение|Газбен жабдықтау
Utilities - Renewable|Возобновляемая энергетика|Жаңартылатын энергетика
Grocery Stores|Продуктовые магазины|Азық-түлік дүкендері
Waste Management|Вывоз и переработка отходов|Қалдықтарды шығару және өңдеу
Airlines|Авиакомпании|Әуе компаниялары
Agricultural Inputs|Удобрения и агрохимия|Тыңайтқыштар және агрохимия
Pharmaceutical Retailers|Аптеки|Дәріханалар
Residential Construction|Жилищное строительство|Тұрғын үй құрылысы
Mortgage Finance|Ипотека|Ипотека
Shell Companies|Компании-оболочки (SPAC)|Қабық компаниялар (SPAC)
"""
IND = {a: [b, c] for a, b, c in (ln.split('|') for ln in _RAW.strip().splitlines())}
