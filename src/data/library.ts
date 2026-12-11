// Стартова бібліотека: укладена вручну з поширених слів сучасної англійської.
// Рівні CEFR орієнтовні (звірені з загальновживаними списками рівнів на кшталт Oxford 3000/5000
// та English Vocabulary Profile), переклади й приклади написані для цього застосунку.
// Формат рядка:
//   en | pos | level | category | IPA | переклад | приклад | переклад прикладу | синоніми | антоніми | форми | словосполучення
// Рядок, що починається з «+», — додаткове значення попереднього слова:
//   + переклад | приклад | переклад прикладу | pos(необов'язково)
// Списки всередині поля розділяються комою.

export const LIBRARY_VERSION = 1;

export const CATEGORIES = [
  'Everyday Life', 'Food & Cooking', 'Travel', 'Work & Career', 'Technology & IT', 'Programming',
  'Education', 'Emotions & Feelings', 'Communication', 'Health', 'Nature', 'Entertainment',
  'Gaming', 'Movies & Series', 'Literature', 'Internet & Social Media', 'Academic',
] as const;

export const CATEGORY_UA: Record<string, string> = {
  'Everyday Life': 'Повсякдення', 'Food & Cooking': 'Їжа та кулінарія', Travel: 'Подорожі',
  'Work & Career': 'Робота та кар\'єра', 'Technology & IT': 'Технології та IT', Programming: 'Програмування',
  Education: 'Освіта', 'Emotions & Feelings': 'Емоції та почуття', Communication: 'Спілкування',
  Health: 'Здоров\'я', Nature: 'Природа', Entertainment: 'Розваги', Gaming: 'Ігри',
  'Movies & Series': 'Фільми та серіали', Literature: 'Література',
  'Internet & Social Media': 'Інтернет і соцмережі', Academic: 'Академічна лексика',
};

export const RAW_LIBRARY = `
house | noun | A1 | Everyday Life | /haʊs/ | будинок | They live in a small house near the river. | Вони живуть у маленькому будинку біля річки. | home | | houses | big house, house party
morning | noun | A1 | Everyday Life | /ˈmɔːnɪŋ/ | ранок | I drink coffee every morning. | Я п'ю каву щоранку. | | evening | mornings | in the morning, good morning
wake up | phrasal verb | A1 | Everyday Life | /weɪk ʌp/ | прокидатися | I usually wake up at seven. | Зазвичай я прокидаюся о сьомій. | | fall asleep | wakes up, woke up, woken up, waking up | wake up early
clean | verb | A1 | Everyday Life | /kliːn/ | прибирати, чистити | I clean my room on Saturdays. | Я прибираю свою кімнату по суботах. | tidy | | cleans, cleaned, cleaning | clean the house
+ чистий | The towels are clean. | Рушники чисті. | adjective
borrow | verb | A2 | Everyday Life | /ˈbɒrəʊ/ | позичати (у когось) | Can I borrow your pen? | Можна позичити твою ручку? | | lend | borrows, borrowed, borrowing | borrow money
lend | verb | A2 | Everyday Life | /lend/ | позичати (комусь), давати в борг | Could you lend me some money? | Ти міг би позичити мені трохи грошей? | | borrow | lends, lent, lending | lend a hand
neighbour | noun | A2 | Everyday Life | /ˈneɪbə/ | сусід, сусідка | Our neighbours are very friendly. | Наші сусіди дуже привітні. | | | neighbours | next-door neighbour
appointment | noun | A2 | Everyday Life | /əˈpɔɪntmənt/ | запис (до лікаря тощо), зустріч | I have a dentist appointment at three. | У мене запис до стоматолога о третій. | meeting | | appointments | make an appointment, cancel an appointment
chore | noun | B1 | Everyday Life | /tʃɔː/ | хатня робота, рутинна справа | Washing the dishes is my least favourite chore. | Миття посуду — моя найнелюбиміша хатня справа. | task | | chores | household chores, do the chores
errand | noun | B1 | Everyday Life | /ˈerənd/ | доручення, дрібна справа (з виходом з дому) | I have to run a few errands this afternoon. | Сьогодні після обіду мені треба зробити кілька справ. | task | | errands | run errands
commute | verb | B1 | Everyday Life | /kəˈmjuːt/ | їздити на роботу (щодня) | She commutes to the city by train. | Вона щодня їздить до міста потягом. | | | commutes, commuted, commuting | commute to work
+ дорога на роботу | My commute takes about an hour. | Дорога на роботу займає в мене близько години. | noun
cosy | adjective | B1 | Everyday Life | /ˈkəʊzi/ | затишний | We found a cosy café on the corner. | Ми знайшли затишне кафе на розі. | comfortable | | cosier, cosiest | cosy room
bread | noun | A1 | Food & Cooking | /bred/ | хліб | Can you buy some bread on your way home? | Можеш купити хліба дорогою додому? | | | | a loaf of bread, fresh bread
hungry | adjective | A1 | Food & Cooking | /ˈhʌŋɡri/ | голодний | I'm really hungry — let's eat. | Я дуже голодна — давай поїмо. | starving | full | hungrier, hungriest | feel hungry
boil | verb | A2 | Food & Cooking | /bɔɪl/ | кип'ятити, варити | Boil the pasta for ten minutes. | Вари макарони десять хвилин. | | | boils, boiled, boiling | boil water, boiled eggs
recipe | noun | A2 | Food & Cooking | /ˈresəpi/ | рецепт | This recipe is from my grandmother. | Цей рецепт від моєї бабусі. | | | recipes | follow a recipe
taste | verb | A2 | Food & Cooking | /teɪst/ | куштувати; мати смак | Taste the soup and add salt if needed. | Скуштуй суп і посоли, якщо треба. | | | tastes, tasted, tasting | taste good
+ смак | I don't like the taste of coffee. | Мені не подобається смак кави. | noun
ingredient | noun | B1 | Food & Cooking | /ɪnˈɡriːdiənt/ | інгредієнт, складник | Mix all the ingredients in a large bowl. | Змішай усі інгредієнти у великій мисці. | component | | ingredients | main ingredient, fresh ingredients
leftovers | noun | B1 | Food & Cooking | /ˈleftəʊvəz/ | залишки їжі | We had leftovers from last night for lunch. | На обід ми доїли залишки з учорашньої вечері. | | | | eat leftovers
spicy | adjective | A2 | Food & Cooking | /ˈspaɪsi/ | гострий, пряний | This curry is too spicy for me. | Це карі для мене надто гостре. | hot | mild | spicier, spiciest | spicy food
stir | verb | B1 | Food & Cooking | /stɜː/ | помішувати | Stir the sauce so it doesn't burn. | Помішуй соус, щоб він не пригорів. | mix | | stirs, stirred, stirring | stir slowly
appetite | noun | B2 | Food & Cooking | /ˈæpɪtaɪt/ | апетит | Running always gives me a huge appetite. | Після бігу в мене завжди величезний апетит. | hunger | | appetites | lose your appetite, healthy appetite
ticket | noun | A1 | Travel | /ˈtɪkɪt/ | квиток | I bought a train ticket to Warsaw. | Я купила квиток на потяг до Варшави. | | | tickets | one-way ticket, return ticket
luggage | noun | A2 | Travel | /ˈlʌɡɪdʒ/ | багаж | How much luggage are you taking? | Скільки багажу ти береш? | baggage | | | hand luggage, lose luggage
abroad | adverb | A2 | Travel | /əˈbrɔːd/ | за кордоном, за кордон | I'd love to study abroad. | Я б дуже хотіла навчатися за кордоном. | overseas | | | go abroad, live abroad
book | verb | A2 | Travel | /bʊk/ | бронювати | We booked a hotel room for two nights. | Ми забронювали номер у готелі на дві ночі. | reserve | | books, booked, booking | book a table, book a flight
+ книга | I'm reading a really good book. | Я читаю дуже гарну книгу. | noun
delay | noun | B1 | Travel | /dɪˈleɪ/ | затримка | There's a two-hour delay on our flight. | Наш рейс затримується на дві години. | | | delays | without delay
+ затримувати, відкладати | The train was delayed by snow. | Потяг затримався через сніг. | verb
destination | noun | B1 | Travel | /ˌdestɪˈneɪʃn/ | пункт призначення | Lisbon is a popular tourist destination. | Лісабон — популярне туристичне місце. | | | destinations | holiday destination, final destination
sightseeing | noun | B1 | Travel | /ˈsaɪtsiːɪŋ/ | огляд визначних пам'яток | We spent the whole day sightseeing. | Ми цілий день оглядали пам'ятки. | | | | go sightseeing
itinerary | noun | B2 | Travel | /aɪˈtɪnərəri/ | маршрут, план подорожі | Our itinerary includes three cities in five days. | Наш маршрут охоплює три міста за п'ять днів. | route, schedule | | itineraries | detailed itinerary
accommodation | noun | B1 | Travel | /əˌkɒməˈdeɪʃn/ | житло (на час поїздки) | Accommodation in the city centre is expensive. | Житло в центрі міста дороге. | lodging | | | find accommodation
departure | noun | B1 | Travel | /dɪˈpɑːtʃə/ | відправлення, виліт | Please arrive two hours before departure. | Будь ласка, прибудьте за дві години до вильоту. | | arrival | departures | departure time, departure lounge
job | noun | A1 | Work & Career | /dʒɒb/ | робота, посада | She got a new job at a bank. | Вона отримала нову роботу в банку. | position | | jobs | full-time job, apply for a job
salary | noun | A2 | Work & Career | /ˈsæləri/ | зарплата (місячна/річна) | The salary is paid at the end of the month. | Зарплату виплачують наприкінці місяця. | wage, pay | | salaries | annual salary, salary increase
interview | noun | A2 | Work & Career | /ˈɪntəvjuː/ | співбесіда; інтерв'ю | I have a job interview tomorrow. | Завтра в мене співбесіда. | | | interviews | job interview
colleague | noun | A2 | Work & Career | /ˈkɒliːɡ/ | колега | My colleagues helped me on my first day. | Колеги допомогли мені в перший день. | co-worker | | colleagues | work colleague
deadline | noun | B1 | Work & Career | /ˈdedlaɪn/ | крайній термін, дедлайн | The deadline for the report is Friday. | Крайній термін для звіту — п'ятниця. | | | deadlines | meet a deadline, miss a deadline
apply | verb | B1 | Work & Career | /əˈplaɪ/ | подавати заяву, претендувати | I applied for a junior developer position. | Я подала заявку на посаду junior-розробника. | | | applies, applied, applying | apply for a job
+ застосовувати | These rules apply to everyone. | Ці правила стосуються всіх. |
experience | noun | A2 | Work & Career | /ɪkˈspɪəriəns/ | досвід | Do you have any experience with C#? | У тебе є досвід роботи з C#? | | | experiences | work experience, gain experience
skill | noun | A2 | Work & Career | /skɪl/ | навичка, вміння | Communication is an important skill. | Спілкування — важлива навичка. | ability | | skills | soft skills, develop a skill
responsibility | noun | B1 | Work & Career | /rɪˌspɒnsəˈbɪləti/ | відповідальність, обов'язок | Testing the code is my responsibility. | Тестування коду — мій обов'язок. | duty | | responsibilities | take responsibility
promotion | noun | B1 | Work & Career | /prəˈməʊʃn/ | підвищення (на посаді) | She got a promotion after two years. | Через два роки вона отримала підвищення. | | | promotions | get a promotion
negotiate | verb | B2 | Work & Career | /nɪˈɡəʊʃieɪt/ | вести переговори, домовлятися | It's worth trying to negotiate your salary. | Варто спробувати домовитися про зарплату. | | | negotiates, negotiated, negotiating | negotiate a deal
resign | verb | B2 | Work & Career | /rɪˈzaɪn/ | звільнятися (за власним бажанням) | He resigned from his job last month. | Минулого місяця він звільнився з роботи. | quit | | resigns, resigned, resigning | resign from a post
computer | noun | A1 | Technology & IT | /kəmˈpjuːtə/ | комп'ютер | I work on my computer all day. | Я працюю за комп'ютером увесь день. | | | computers | computer science
download | verb | A2 | Technology & IT | /ˌdaʊnˈləʊd/ | завантажувати (з мережі) | You can download the app for free. | Застосунок можна завантажити безкоштовно. | | upload | downloads, downloaded, downloading | download a file
device | noun | B1 | Technology & IT | /dɪˈvaɪs/ | пристрій | The app works on any device. | Застосунок працює на будь-якому пристрої. | gadget | | devices | mobile device
update | noun | B1 | Technology & IT | /ˈʌpdeɪt/ | оновлення | Install the latest update to fix the bug. | Встанови останнє оновлення, щоб виправити помилку. | | | updates | software update
+ оновлювати | Don't forget to update your browser. | Не забудь оновити браузер. | verb
storage | noun | B1 | Technology & IT | /ˈstɔːrɪdʒ/ | сховище, пам'ять (для даних) | My phone is running out of storage. | На моєму телефоні закінчується пам'ять. | | | | cloud storage, storage space
reliable | adjective | B1 | Technology & IT | /rɪˈlaɪəbl/ | надійний | We need a reliable internet connection. | Нам потрібне надійне з'єднання з інтернетом. | dependable | unreliable | | reliable source
feature | noun | B1 | Technology & IT | /ˈfiːtʃə/ | функція, особливість | The new version has a dark mode feature. | У новій версії є функція темної теми. | function | | features | key feature, new feature
security | noun | B1 | Technology & IT | /sɪˈkjʊərəti/ | безпека, захист | Use two-factor authentication for better security. | Використовуй двофакторну автентифікацію для кращого захисту. | safety | | | data security, security breach
encrypt | verb | C1 | Technology & IT | /ɪnˈkrɪpt/ | шифрувати | All messages are encrypted end to end. | Усі повідомлення шифруються наскрізно. | encode | decrypt | encrypts, encrypted, encrypting | encrypt data
bandwidth | noun | C1 | Technology & IT | /ˈbændwɪdθ/ | пропускна здатність | Video calls use a lot of bandwidth. | Відеодзвінки споживають багато пропускної здатності. | | | | high bandwidth
+ ресурс (час, сили — розм.) | I don't have the bandwidth for another project right now. | Зараз у мене немає ресурсу на ще один проєкт. |
bug | noun | B1 | Programming | /bʌɡ/ | помилка (у програмі), баг | I spent two hours looking for a bug. | Я дві години шукала баг. | defect, error | | bugs | fix a bug
+ комаха, жук | There's a bug on the window. | На вікні сидить комаха. |
debug | verb | B2 | Programming | /ˌdiːˈbʌɡ/ | налагоджувати (код) | Use breakpoints to debug the method. | Використовуй точки зупину, щоб налагодити метод. | | | debugs, debugged, debugging | debug code
deploy | verb | C1 | Programming | /dɪˈplɔɪ/ | розгортати (застосунок) | We deploy to production every Friday. | Ми розгортаємо на продакшн щоп'ятниці. | release | | deploys, deployed, deploying | deploy an app
+ розміщувати (війська, ресурси) | The company deployed extra staff during the holidays. | На свята компанія залучила додатковий персонал. |
repository | noun | C1 | Programming | /rɪˈpɒzətri/ | репозиторій, сховище | Clone the repository and run the tests. | Склонуй репозиторій і запусти тести. | repo | | repositories | code repository
variable | noun | B2 | Programming | /ˈveəriəbl/ | змінна | Give your variables meaningful names. | Давай змінним змістовні назви. | | constant | variables | declare a variable, local variable
+ мінливий, змінний | The weather here is very variable. | Погода тут дуже мінлива. | adjective
loop | noun | B2 | Programming | /luːp/ | цикл; петля | The loop runs until the list is empty. | Цикл виконується, поки список не стане порожнім. | | | loops | for loop, infinite loop
requirement | noun | B2 | Programming | /rɪˈkwaɪəmənt/ | вимога | Read the requirements before you start coding. | Прочитай вимоги, перш ніж почати писати код. | | | requirements | meet requirements, system requirements
implement | verb | B2 | Programming | /ˈɪmplɪment/ | реалізовувати, впроваджувати | We implemented the feature in two days. | Ми реалізували функцію за два дні. | carry out | | implements, implemented, implementing | implement a feature, implement an interface
refactor | verb | C1 | Programming | /ˌriːˈfæktə/ | рефакторити, переписувати код без зміни поведінки | Let's refactor this class before adding new features. | Давай відрефакторимо цей клас, перш ніж додавати нові функції. | | | refactors, refactored, refactoring | refactor code
compile | verb | B2 | Programming | /kəmˈpaɪl/ | компілювати | The project doesn't compile after the merge. | Після злиття проєкт не компілюється. | build | | compiles, compiled, compiling | compile code
+ укладати, збирати (дані) | She compiled a list of useful words. | Вона склала список корисних слів. |
straightforward | adjective | B2 | Programming | /ˌstreɪtˈfɔːwəd/ | простий, зрозумілий | The fix was more straightforward than I expected. | Виправлення виявилося простішим, ніж я очікувала. | simple | complicated | | fairly straightforward
lesson | noun | A1 | Education | /ˈlesn/ | урок | Our English lesson starts at nine. | Наш урок англійської починається о дев'ятій. | class | | lessons | have a lesson
homework | noun | A1 | Education | /ˈhəʊmwɜːk/ | домашнє завдання | I haven't done my homework yet. | Я ще не зробила домашнє завдання. | | | | do homework
exam | noun | A1 | Education | /ɪɡˈzæm/ | іспит | I passed the exam! | Я склала іспит! | test | | exams | pass an exam, fail an exam, take an exam
improve | verb | A2 | Education | /ɪmˈpruːv/ | покращувати(ся) | I want to improve my English. | Я хочу покращити свою англійську. | develop | worsen | improves, improved, improving | improve skills
knowledge | noun | B1 | Education | /ˈnɒlɪdʒ/ | знання | Practice turns knowledge into skill. | Практика перетворює знання на навичку. | | | | general knowledge, basic knowledge
degree | noun | B1 | Education | /dɪˈɡriː/ | науковий ступінь, диплом | She has a degree in computer science. | У неї диплом з комп'ютерних наук. | | | degrees | bachelor's degree, master's degree
+ градус | It's 30 degrees outside. | Надворі 30 градусів. |
+ ступінь, міра | To some degree, you're right. | Певною мірою ти маєш рацію. |
memorize | verb | B1 | Education | /ˈmeməraɪz/ | запам'ятовувати, завчати | It's easier to memorize words in context. | Слова легше запам'ятовувати в контексті. | learn by heart | forget | memorizes, memorized, memorizing | memorize words
assignment | noun | B1 | Education | /əˈsaɪnmənt/ | завдання (навчальне), робота | The assignment is due next Monday. | Завдання треба здати наступного понеділка. | task | | assignments | hand in an assignment
fluent | adjective | B2 | Education | /ˈfluːənt/ | вільний (про мову) | She is fluent in three languages. | Вона вільно володіє трьома мовами. | | | | fluent English, become fluent
thesis | noun | C1 | Education | /ˈθiːsɪs/ | дипломна робота, дисертація; теза | He is writing his thesis on machine learning. | Він пише дипломну роботу про машинне навчання. | dissertation | | theses | master's thesis
happy | adjective | A1 | Emotions & Feelings | /ˈhæpi/ | щасливий, радий | I'm so happy to see you! | Я така рада тебе бачити! | glad | sad | happier, happiest | feel happy
angry | adjective | A1 | Emotions & Feelings | /ˈæŋɡri/ | сердитий, злий | Why are you angry with me? | Чому ти на мене сердишся? | mad | calm | angrier, angriest | get angry
worried | adjective | A2 | Emotions & Feelings | /ˈwʌrid/ | стурбований, схвильований | I'm worried about the exam. | Я хвилююся через іспит. | anxious | relaxed | | worried about
embarrassed | adjective | B1 | Emotions & Feelings | /ɪmˈbærəst/ | збентежений, присоромлений | I was so embarrassed when I forgot his name. | Мені було так ніяково, коли я забула його ім'я. | ashamed | | | feel embarrassed
disappointed | adjective | B1 | Emotions & Feelings | /ˌdɪsəˈpɔɪntɪd/ | розчарований | I was disappointed with the ending. | Мене розчарувала кінцівка. | let down | pleased | | deeply disappointed
lonely | adjective | B1 | Emotions & Feelings | /ˈləʊnli/ | самотній | He felt lonely in the new city. | У новому місті він почувався самотнім. | | | lonelier, loneliest | feel lonely
overwhelmed | adjective | B2 | Emotions & Feelings | /ˌəʊvəˈwelmd/ | приголомшений, перевантажений | I feel overwhelmed by all the tasks. | Мене перевантажують усі ці завдання. | | | | feel overwhelmed
relieved | adjective | B1 | Emotions & Feelings | /rɪˈliːvd/ | який відчуває полегшення | I was relieved when the test was over. | Я відчула полегшення, коли тест закінчився. | | | | feel relieved
grateful | adjective | B1 | Emotions & Feelings | /ˈɡreɪtfl/ | вдячний | I'm grateful for your help. | Я вдячна за твою допомогу. | thankful | ungrateful | | deeply grateful
nostalgic | adjective | C1 | Emotions & Feelings | /nɒˈstældʒɪk/ | ностальгійний, сповнений ностальгії | This song makes me feel nostalgic. | Ця пісня викликає в мене ностальгію. | | | | feel nostalgic
resentment | noun | C1 | Emotions & Feelings | /rɪˈzentmənt/ | образа, обурення | She felt deep resentment towards her boss. | Вона відчувала глибоку образу на свого начальника. | bitterness | | | feel resentment
talk | verb | A1 | Communication | /tɔːk/ | говорити, розмовляти | Can we talk later? | Ми можемо поговорити пізніше? | speak | | talks, talked, talking | talk to someone, talk about
explain | verb | A2 | Communication | /ɪkˈspleɪn/ | пояснювати | Can you explain this rule again? | Можеш ще раз пояснити це правило? | | | explains, explained, explaining | explain why
argue | verb | B1 | Communication | /ˈɑːɡjuː/ | сперечатися | They argue about money all the time. | Вони постійно сперечаються через гроші. | quarrel | agree | argues, argued, arguing | argue with someone
+ доводити, стверджувати | She argues that the plan is too risky. | Вона стверджує, що план надто ризикований. |
apologize | verb | B1 | Communication | /əˈpɒlədʒaɪz/ | вибачатися | I apologize for being late. | Перепрошую за запізнення. | say sorry | | apologizes, apologized, apologizing | apologize for something
persuade | verb | B1 | Communication | /pəˈsweɪd/ | переконувати, умовляти | I persuaded her to join the course. | Я умовила її записатися на курс. | convince | discourage | persuades, persuaded, persuading | persuade someone to do something
mention | verb | B1 | Communication | /ˈmenʃn/ | згадувати | He didn't mention that he was moving. | Він не згадав, що переїжджає. | | | mentions, mentioned, mentioning | worth mentioning
misunderstanding | noun | B2 | Communication | /ˌmɪsʌndəˈstændɪŋ/ | непорозуміння | It was just a misunderstanding. | Це було просто непорозуміння. | | | misunderstandings | clear up a misunderstanding
straight to the point | phrase | B2 | Communication | /streɪt tə ðə pɔɪnt/ | одразу до суті | Let me get straight to the point. | Дозвольте перейти одразу до суті. | | | | get straight to the point
emphasize | verb | B2 | Communication | /ˈemfəsaɪz/ | наголошувати, підкреслювати | She emphasized the importance of practice. | Вона наголосила на важливості практики. | stress, highlight | | emphasizes, emphasized, emphasizing | emphasize the need
eloquent | adjective | C1 | Communication | /ˈeləkwənt/ | красномовний | He gave an eloquent speech. | Він виголосив красномовну промову. | articulate | | | eloquent speech
headache | noun | A2 | Health | /ˈhedeɪk/ | головний біль | I have a terrible headache. | У мене жахливо болить голова. | | | headaches | have a headache
medicine | noun | A2 | Health | /ˈmedsn/ | ліки; медицина | Take this medicine twice a day. | Приймай ці ліки двічі на день. | medication | | medicines | take medicine
symptom | noun | B1 | Health | /ˈsɪmptəm/ | симптом | Fever is a common symptom of flu. | Температура — поширений симптом грипу. | sign | | symptoms | common symptoms
recover | verb | B1 | Health | /rɪˈkʌvə/ | одужувати, відновлюватися | It took me a week to recover from the flu. | Мені знадобився тиждень, щоб одужати від грипу. | get better | | recovers, recovered, recovering | recover from
exhausted | adjective | B1 | Health | /ɪɡˈzɔːstɪd/ | виснажений | I'm exhausted after the night shift. | Я виснажена після нічної зміни. | worn out | energetic | | completely exhausted
prescription | noun | B2 | Health | /prɪˈskrɪpʃn/ | рецепт (лікаря) | You need a prescription for these pills. | На ці таблетки потрібен рецепт. | | | prescriptions | write a prescription
habit | noun | A2 | Health | /ˈhæbɪt/ | звичка | Reading before bed is a good habit. | Читання перед сном — гарна звичка. | routine | | habits | bad habit, break a habit
weather | noun | A1 | Nature | /ˈweðə/ | погода | The weather is lovely today. | Сьогодні чудова погода. | | | | weather forecast, bad weather
tree | noun | A1 | Nature | /triː/ | дерево | There's an old oak tree in our yard. | У нашому дворі росте старий дуб. | | | trees | plant a tree
environment | noun | B1 | Nature | /ɪnˈvaɪrənmənt/ | довкілля; середовище | We must protect the environment. | Ми мусимо захищати довкілля. | | | environments | protect the environment, work environment
landscape | noun | B1 | Nature | /ˈlændskeɪp/ | краєвид, ландшафт | The mountain landscape was breathtaking. | Гірський краєвид захоплював подих. | scenery | | landscapes | beautiful landscape
species | noun | B2 | Nature | /ˈspiːʃiːz/ | вид (біологічний) | This species of bird is very rare. | Цей вид птахів дуже рідкісний. | | | species | endangered species
drought | noun | B2 | Nature | /draʊt/ | посуха | The drought destroyed most of the crops. | Посуха знищила більшість урожаю. | | flood | droughts | severe drought
wilderness | noun | C1 | Nature | /ˈwɪldənəs/ | дика місцевість, глушина | They spent a week in the wilderness. | Вони провели тиждень у дикій місцевості. | wild | | | in the wilderness
concert | noun | A1 | Entertainment | /ˈkɒnsət/ | концерт | We're going to a concert on Saturday. | У суботу ми йдемо на концерт. | gig | | concerts | live concert
fan | noun | A2 | Entertainment | /fæn/ | фанат, шанувальник | I've been a fan of this band since 2018. | Я фанатка цього гурту з 2018 року. | supporter | | fans | big fan, huge fan
+ вентилятор | Turn on the fan, it's hot. | Увімкни вентилятор, спекотно. |
performance | noun | B1 | Entertainment | /pəˈfɔːməns/ | виступ; продуктивність | Their live performance was incredible. | Їхній живий виступ був неймовірним. | show | | performances | live performance, high performance
audience | noun | B1 | Entertainment | /ˈɔːdiəns/ | глядачі, аудиторія | The audience sang along to every song. | Глядачі підспівували кожній пісні. | crowd, viewers | | audiences | target audience
lyrics | noun | B1 | Entertainment | /ˈlɪrɪks/ | слова пісні | I know all the lyrics by heart. | Я знаю всі слова пісні напам'ять. | words | | | song lyrics
release | verb | B1 | Entertainment | /rɪˈliːs/ | випускати (альбом, фільм) | The band will release a new album in spring. | Гурт випустить новий альбом навесні. | launch | | releases, released, releasing | release an album
+ звільняти, відпускати | The bird was released back into the wild. | Птаха випустили назад у дику природу. |
entertaining | adjective | B2 | Entertainment | /ˌentəˈteɪnɪŋ/ | розважальний, захопливий | The show was surprisingly entertaining. | Шоу виявилося напрочуд захопливим. | amusing | boring | | highly entertaining
level | noun | A2 | Gaming | /ˈlevl/ | рівень | I'm stuck on level five. | Я застрягла на п'ятому рівні. | stage | | levels | next level, level up
save | verb | A2 | Gaming | /seɪv/ | зберігати (гру, файл) | Don't forget to save the game before the boss fight. | Не забудь зберегти гру перед битвою з босом. | | | saves, saved, saving | save progress
+ рятувати | He saved the cat from the fire. | Він врятував кота з пожежі. |
+ заощаджувати | I'm saving money for a trip. | Я заощаджую гроші на подорож. |
quest | noun | B2 | Gaming | /kwest/ | квест, завдання; пошук | This side quest has a really sad story. | У цього побічного квесту дуже сумна історія. | mission | | quests | side quest, main quest
skip | verb | B1 | Gaming | /skɪp/ | пропускати | You can skip the cutscene by pressing Esc. | Катсцену можна пропустити, натиснувши Esc. | | | skips, skipped, skipping | skip a class
character | noun | A2 | Gaming | /ˈkærəktə/ | персонаж; характер | Who is your favourite character? | Хто твій улюблений персонаж? | | | characters | main character
atmosphere | noun | B1 | Gaming | /ˈætməsfɪə/ | атмосфера | The game has a dark, creepy atmosphere. | У гри темна, моторошна атмосфера. | mood | | atmospheres | create an atmosphere
challenging | adjective | B2 | Gaming | /ˈtʃælɪndʒɪŋ/ | складний (але цікавий), що кидає виклик | The last boss is really challenging. | Останній бос справді складний. | demanding | easy | | challenging task
immersive | adjective | C1 | Gaming | /ɪˈmɜːsɪv/ | що занурює, імерсивний | Night City feels incredibly immersive. | Найт-Сіті неймовірно занурює в себе. | absorbing | | | immersive experience
spawn | verb | C1 | Gaming | /spɔːn/ | з'являтися (у грі), спавнитися; породжувати | Enemies spawn near the bridge. | Вороги з'являються біля мосту. | | | spawns, spawned, spawning | spawn point
film | noun | A1 | Movies & Series | /fɪlm/ | фільм | Let's watch a film tonight. | Давай подивимося фільм сьогодні ввечері. | movie | | films | watch a film
episode | noun | B1 | Movies & Series | /ˈepɪsəʊd/ | серія, епізод | I watched three episodes in a row. | Я подивилася три серії поспіль. | | | episodes | the latest episode
plot | noun | B1 | Movies & Series | /plɒt/ | сюжет | The plot is hard to follow. | За сюжетом важко стежити. | storyline | | plots | plot twist
spoiler | noun | B2 | Movies & Series | /ˈspɔɪlə/ | спойлер | No spoilers, please — I haven't finished it! | Без спойлерів, будь ласка, — я ще не додивилася! | | | spoilers | spoiler alert
subtitles | noun | B1 | Movies & Series | /ˈsʌbtaɪtlz/ | субтитри | I watch anime with subtitles. | Я дивлюся аніме із субтитрами. | captions | | | with subtitles, turn on subtitles
binge-watch | verb | C1 | Movies & Series | /ˈbɪndʒ wɒtʃ/ | дивитися серіал запоєм | We binge-watched the whole season in one weekend. | Ми подивилися весь сезон запоєм за один вікенд. | | | binge-watches, binge-watched, binge-watching | binge-watch a series
cast | noun | B2 | Movies & Series | /kɑːst/ | акторський склад | The cast is amazing. | Акторський склад чудовий. | | | casts | main cast
+ кидати; обирати на роль | She was cast as the main villain. | Її обрали на роль головної лиходійки. | verb
novel | noun | B1 | Literature | /ˈnɒvl/ | роман | I'm reading a novel by Haruki Murakami. | Я читаю роман Харукі Муракамі. | | | novels | graphic novel
+ новий, оригінальний | That's a novel idea! | Це оригінальна ідея! | adjective
author | noun | A2 | Literature | /ˈɔːθə/ | автор | Who is the author of this book? | Хто автор цієї книги? | writer | | authors | favourite author
chapter | noun | B1 | Literature | /ˈtʃæptə/ | розділ | Read the first chapter for tomorrow. | Прочитай перший розділ на завтра. | | | chapters | the next chapter
narrator | noun | B2 | Literature | /nəˈreɪtə/ | оповідач | The narrator can't be trusted. | Оповідачеві не можна довіряти. | storyteller | | narrators | unreliable narrator
metaphor | noun | B2 | Literature | /ˈmetəfə/ | метафора | Life is a journey is a common metaphor. | «Життя — це подорож» — поширена метафора. | | | metaphors | use a metaphor
protagonist | noun | C1 | Literature | /prəˈtæɡənɪst/ | головний герой | The protagonist is a young detective. | Головний герой — молодий детектив. | main character, hero | antagonist | protagonists | the main protagonist
post | verb | A2 | Internet & Social Media | /pəʊst/ | публікувати, викладати | She posted a photo from the concert. | Вона виклала фото з концерту. | share, publish | | posts, posted, posting | post online
+ допис, пост | His last post got a thousand likes. | Його останній пост зібрав тисячу вподобань. | noun
follower | noun | B1 | Internet & Social Media | /ˈfɒləʊə/ | підписник | The account has two million followers. | Цей акаунт має два мільйони підписників. | subscriber | | followers | gain followers
share | verb | A2 | Internet & Social Media | /ʃeə/ | ділитися, поширювати | Share the link with your friends. | Поділися посиланням з друзями. | | | shares, shared, sharing | share a post
+ частка, акція | She sold her shares in the company. | Вона продала свої акції компанії. | noun
trend | noun | B1 | Internet & Social Media | /trend/ | тенденція, тренд | This dance became a trend on TikTok. | Цей танець став трендом у TikTok. | | | trends | current trend, follow a trend
viral | adjective | B2 | Internet & Social Media | /ˈvaɪrəl/ | вірусний (що швидко поширюється) | The video went viral overnight. | Відео за ніч стало вірусним. | | | | go viral
notification | noun | B2 | Internet & Social Media | /ˌnəʊtɪfɪˈkeɪʃn/ | сповіщення | I turned off notifications to focus. | Я вимкнула сповіщення, щоб зосередитися. | alert | | notifications | push notification
privacy | noun | B2 | Internet & Social Media | /ˈprɪvəsi/ | приватність, конфіденційність | Check your privacy settings. | Перевір налаштування конфіденційності. | | | | privacy settings, invade privacy
scroll | verb | B2 | Internet & Social Media | /skrəʊl/ | гортати, прокручувати | I spent an hour scrolling through my feed. | Я годину гортала стрічку. | | | scrolls, scrolled, scrolling | scroll down
analyse | verb | B2 | Academic | /ˈænəlaɪz/ | аналізувати | We need to analyse the results carefully. | Нам треба ретельно проаналізувати результати. | examine | | analyses, analysed, analysing | analyse data
significant | adjective | B2 | Academic | /sɪɡˈnɪfɪkənt/ | значний, суттєвий | There was a significant improvement in her scores. | Її результати суттєво покращилися. | considerable | insignificant | | significant difference
approach | noun | B2 | Academic | /əˈprəʊtʃ/ | підхід | Spaced repetition is an effective approach to learning words. | Інтервальне повторення — ефективний підхід до вивчення слів. | method | | approaches | a new approach
+ наближатися | Winter is approaching. | Наближається зима. | verb
evidence | noun | B2 | Academic | /ˈevɪdəns/ | докази, свідчення | There is no evidence that this works. | Немає доказів, що це працює. | proof | | | strong evidence, scientific evidence
assume | verb | B2 | Academic | /əˈsjuːm/ | припускати | I assumed you already knew. | Я припустила, що ти вже знаєш. | suppose | | assumes, assumed, assuming | assume that
consequence | noun | B2 | Academic | /ˈkɒnsɪkwəns/ | наслідок | Every decision has consequences. | Кожне рішення має наслідки. | result, outcome | cause | consequences | as a consequence
comprehensive | adjective | C1 | Academic | /ˌkɒmprɪˈhensɪv/ | всебічний, вичерпний | The book gives a comprehensive overview of the topic. | Книга дає вичерпний огляд теми. | thorough | partial | | comprehensive review
inevitable | adjective | C1 | Academic | /ɪnˈevɪtəbl/ | неминучий | Some mistakes are inevitable when you learn. | Під час навчання деякі помилки неминучі. | unavoidable | avoidable | | almost inevitable
ambiguous | adjective | C1 | Academic | /æmˈbɪɡjuəs/ | неоднозначний, двозначний | The instructions were ambiguous. | Інструкції були неоднозначними. | unclear, vague | clear | | ambiguous wording
undermine | verb | C1 | Academic | /ˌʌndəˈmaɪn/ | підривати, послаблювати | Constant criticism can undermine confidence. | Постійна критика може підірвати впевненість. | weaken | strengthen | undermines, undermined, undermining | undermine trust
nuance | noun | C1 | Academic | /ˈnjuːɑːns/ | нюанс, відтінок | Translators must capture every nuance of meaning. | Перекладачі мають передати кожен нюанс значення. | subtlety | | nuances | subtle nuance
ubiquitous | adjective | C2 | Academic | /juːˈbɪkwɪtəs/ | всюдисущий, повсюдний | Smartphones have become ubiquitous. | Смартфони стали повсюдними. | omnipresent | rare | | ubiquitous technology
ephemeral | adjective | C2 | Academic | /ɪˈfemərəl/ | швидкоплинний, ефемерний | Fame on social media is often ephemeral. | Слава в соцмережах часто швидкоплинна. | fleeting, transient | permanent | | ephemeral nature
meticulous | adjective | C2 | Academic | /məˈtɪkjələs/ | прискіпливий, ретельний | She keeps meticulous notes. | Вона веде надзвичайно ретельні нотатки. | thorough, careful | careless | | meticulous attention to detail
serendipity | noun | C2 | Academic | /ˌserənˈdɪpəti/ | щаслива випадковість | They met by pure serendipity. | Вони познайомилися завдяки щасливій випадковості. | luck | | | pure serendipity
stay | verb | A1 | Everyday Life | /steɪ/ | залишатися; зупинятися (десь) | I was so tired that I could barely stay awake. | Я була така втомлена, що ледве могла не заснути. | remain | leave | stays, stayed, staying | stay awake, stay at home
+ зупинятися (в готелі тощо) | We stayed at a small hotel by the sea. | Ми зупинилися в маленькому готелі біля моря. |
give up | phrasal verb | B1 | Everyday Life | /ɡɪv ʌp/ | здаватися; кидати (звичку) | Don't give up — you're almost there! | Не здавайся — ти майже у цілі! | quit | | gives up, gave up, given up, giving up | give up smoking
look forward to | phrasal verb | B1 | Communication | /lʊk ˈfɔːwəd tuː/ | з нетерпінням чекати | I'm looking forward to the weekend. | Я з нетерпінням чекаю вихідних. | | dread | looks forward to, looked forward to, looking forward to | look forward to hearing from you
figure out | phrasal verb | B1 | Programming | /ˈfɪɡə aʊt/ | з'ясувати, розібратися | I finally figured out why the test was failing. | Я нарешті розібралася, чому падав тест. | work out | | figures out, figured out, figuring out | figure out how
come up with | phrasal verb | B2 | Work & Career | /kʌm ʌp wɪð/ | вигадати, запропонувати (ідею) | She came up with a great idea for the game. | Вона вигадала чудову ідею для гри. | think of | | comes up with, came up with, coming up with | come up with a solution
`;
