# Подборка YouTube для Datariot

Обновлено: 29 ноября 2026. В ленте 63 видео с официальных каналов авторов и правообладателей
(TED, BBC Earth, Netflix, National Geographic, Olympics, Red Bull, Huberman Lab, JRE Clips, Lex Fridman,
Kurzgesagt, Veritasium, 3Blue1Brown и др.).

**Как это работает.** Видео не скачиваются и не перезаливаются: карточка берёт превью с `i.ytimg.com`,
а по нажатию открывается официальный встроенный плеер YouTube (`youtube-nocookie.com`) с атрибуцией
автора и кнопкой «Open YouTube». Список лежит в `src/lib/curated/youtube.json` и показывается во вкладке
Feed вперемешку с Instagram-подборкой; фильтры Sport / Nature / Podcasts / Motivation / Education.
Если в таблице `curated_reels` появятся строки с YouTube-ссылками, они встанут перед этим списком.

**Проверка.** Каждая ссылка проверена через официальный oEmbed YouTube: видео публичное и автор разрешил
встраивание. Перезалитые копии с чужих каналов не брались. Длительность — по данным YouTube на дату отбора.
Видео может стать недоступным в отдельных странах; тогда плеер покажет ошибку и предложит открыть оригинал.

## Как добавить видео

1. Добавьте запись в `src/lib/curated/youtube.json` (`source_url` вида `https://www.youtube.com/watch?v=ID`,
   английский `title` для интерфейса, `title_ru`, `creator` — название канала, `category` из
   `VIDEO_CATEGORIES`, `topic`, `duration_seconds`, `position`).
2. Проверьте ссылки: `python3 datariot-seeder/youtube/verify.py src/lib/curated/youtube.json`
3. Тесты: `node --test scripts/test-curated-feed.cjs`
4. Пересоберите веб-версию: `npm run build:web`

## Спорт и спортсмены (Sport): 11

| Видео | Канал | Длительность | Ссылка |
| --- | --- | --- | --- |
| Как Алекс Хоннолд прошёл Эль-Капитан без страховки | TED | 11:50 | [Смотреть](https://www.youtube.com/watch?v=6iM6M_7wBMc) |
| Алекс Хоннолд без страховки на небоскрёбе Тайбэй 101 | Netflix Sports | 3:00 | [Смотреть](https://www.youtube.com/watch?v=KkVZm5UuXIs) |
| Последний километр Элиуда Кипчоге: марафон быстрее двух часов | INEOS 1:59 Challenge | 4:10 | [Смотреть](https://www.youtube.com/watch?v=MoxFkJlVZlA) |
| Мировой рекорд Усэйна Болта 9,58 в Берлине | World Athletics | 18:09 | [Смотреть](https://www.youtube.com/watch?v=DiJKCQSkjOw) |
| Путь воды: Майкл Фелпс | Olympic Games | 12:59 | [Смотреть](https://www.youtube.com/watch?v=xoZyDeGWD2U) |
| Наперекор гравитации: Симона Байлз | Olympic Games | 7:05 | [Смотреть](https://www.youtube.com/watch?v=MKmEfIHmJTU) |
| Дерек Редмонд финиширует вместе с отцом | Olympic Games | 2:36 | [Смотреть](https://www.youtube.com/watch?v=t2G8KVzTwfw) |
| Феликс Баумгартнер прыгает с края космоса | Red Bull | 3:30 | [Смотреть](https://www.youtube.com/watch?v=Hz2F_S3Tl0Y) |
| Дэнни Макаскилл на хребте острова Скай | Cut Media | 7:39 | [Смотреть](https://www.youtube.com/watch?v=xQ_IQS3VKjA) |
| Дик и Рик Хойт: отец и сын на Ironman | IRONMAN Triathlon | 6:40 | [Смотреть](https://www.youtube.com/watch?v=dDnrLv6z-mM) |
| Гигантские волны Назаре | Olympic Games | 6:35 | [Смотреть](https://www.youtube.com/watch?v=GJc4Ir78KdE) |

## Подкасты (Podcasts): 12

| Видео | Канал | Длительность | Ссылка |
| --- | --- | --- | --- |
| Как поднять базовый уровень дофамина и мотивацию | Huberman Lab Clips | 8:04 | [Смотреть](https://www.youtube.com/watch?v=35lS7gJVTyA) |
| Как быстрее засыпать | Huberman Lab Clips | 8:21 | [Смотреть](https://www.youtube.com/watch?v=_HQWOzOIG6I) |
| Дэвид Гоггинс о том, как развить железную волю | Huberman Lab Clips | 13:14 | [Смотреть](https://www.youtube.com/watch?v=84dYijIpWjQ) |
| Джо Роган и Дэвид Гоггинс о ментальной стойкости | JRE Clips | 20:00 | [Смотреть](https://www.youtube.com/watch?v=QIz15aJR3Mw) |
| Майк Тайсон о том, чему его научил Кас Д'Амато | JRE Clips | 3:07 | [Смотреть](https://www.youtube.com/watch?v=0_L7g7fBihI) |
| Дэвид Гоггинс: выиграй утро | Lex Fridman | 3:46 | [Смотреть](https://www.youtube.com/watch?v=lsTRQNoj0q4) |
| Советы молодым в эпоху ИИ | Lex Clips | 17:05 | [Смотреть](https://www.youtube.com/watch?v=Kw7THrfbA5U) |
| Коби Брайант о том, как найти своё дело | Jay Shetty Podcast | 43:05 | [Смотреть](https://www.youtube.com/watch?v=g2cQ2kD6lzs) |
| Джоко Виллинк: дисциплина накапливается, слабость тоже | Chris Williamson | 10:01 | [Смотреть](https://www.youtube.com/watch?v=f9PkpSRX8lU) |
| Дисциплина — это действительно просто | Chris Williamson | 10:48 | [Смотреть](https://www.youtube.com/watch?v=G57QInhSnJk) |
| 60 лет жизненного опыта — если кажется, что ты отстаёшь | Rich Roll Podcast Clips | 14:43 | [Смотреть](https://www.youtube.com/watch?v=yRg8WlJWbqc) |
| Дэвид Гоггинс: представь себя на финише | Rich Roll | 9:45 | [Смотреть](https://www.youtube.com/watch?v=uVz9asI4Nx0) |

## Природа (Nature): 14

| Видео | Канал | Длительность | Ссылка |
| --- | --- | --- | --- |
| Игуана против змей | BBC Earth | 4:27 | [Смотреть](https://www.youtube.com/watch?v=el4CQj-TCbA) |
| Снежный барс охотится на скалах | BBC Earth | 3:32 | [Смотреть](https://www.youtube.com/watch?v=Uj0EVT-Ekog) |
| Осьминог выходит на сушу за добычей | BBC Earth | 3:55 | [Смотреть](https://www.youtube.com/watch?v=ebeNeQFUMa0) |
| Косатки охотятся сообща, поднимая волну | BBC Earth | 3:20 | [Смотреть](https://www.youtube.com/watch?v=fs8ZveNZQ8g) |
| Горбатые киты мешают охоте косаток | National Geographic | 1:35 | [Смотреть](https://www.youtube.com/watch?v=QzgH4A_AOE0) |
| Танец райских птиц | Netflix | 4:26 | [Смотреть](https://www.youtube.com/watch?v=rX40mBb8bkU) |
| Козлята спасаются от леопарда на отвесной скале | BBC Earth | 3:07 | [Смотреть](https://www.youtube.com/watch?v=Px_jxDciF1M) |
| Наша планета: одна планета (полная серия) | Netflix | 49:28 | [Смотреть](https://www.youtube.com/watch?v=GfO-3Oir-qM) |
| Наша планета: ледяные миры (полная серия) | Netflix | 53:32 | [Смотреть](https://www.youtube.com/watch?v=cTQ3Ko9ZKg8) |
| Деревья гораздо страннее, чем кажется | Kurzgesagt – In a Nutshell | 11:27 | [Смотреть](https://www.youtube.com/watch?v=ZSch_NgZpQs) |
| Мегаколония из миллиарда муравьёв | Kurzgesagt – In a Nutshell | 8:12 | [Смотреть](https://www.youtube.com/watch?v=cqECNYmM23A) |
| Кто живёт в глубинах океана | Kurzgesagt – In a Nutshell | 11:20 | [Смотреть](https://www.youtube.com/watch?v=PaErPyEnDvk) |
| Почему мозг осьминога такой необычный | TED-Ed | 4:17 | [Смотреть](https://www.youtube.com/watch?v=VLkKiVIBxXU) |
| Самое крутое изобретение природы — этот лист | Mark Rober | 0:57 | [Смотреть](https://www.youtube.com/watch?v=SyK_te4Zu3c) |

## Мотивация (Motivation): 11

| Видео | Канал | Длительность | Ссылка |
| --- | --- | --- | --- |
| Стив Джобс: оставайтесь голодными, оставайтесь безрассудными | Stanford | 15:05 | [Смотреть](https://www.youtube.com/watch?v=UF8uR6Z6KLc) |
| Адмирал Макрейвен: хочешь изменить мир — заправь кровать | The University of Texas at Austin | 19:27 | [Смотреть](https://www.youtube.com/watch?v=yaQZFhrW0fU) |
| Джоко Виллинк: «Хорошо» | Jocko Podcast | 2:20 | [Смотреть](https://www.youtube.com/watch?v=IdTMDpizis8) |
| Упорство: сила страсти и настойчивости | TED | 6:13 | [Смотреть](https://www.youtube.com/watch?v=H14bBuluwB8) |
| Попробуй что-то новое на 30 дней | TED | 3:28 | [Смотреть](https://www.youtube.com/watch?v=JnfBXjWm7hc) |
| В голове у мастера прокрастинации | TED | 14:04 | [Смотреть](https://www.youtube.com/watch?v=arj7oStGLkU) |
| Сила уязвимости | TED | 20:50 | [Смотреть](https://www.youtube.com/watch?v=iCvmsMzlF7o) |
| Как великие лидеры вдохновляют действовать | TED | 18:35 | [Смотреть](https://www.youtube.com/watch?v=qp0HIF3SfI4) |
| Дензел Вашингтон: падай вперёд | University of Pennsylvania | 22:36 | [Смотреть](https://www.youtube.com/watch?v=vpW2sGlCtaE) |
| Рэнди Пауш: напутствие выпускникам | Carnegie Mellon University | 6:33 | [Смотреть](https://www.youtube.com/watch?v=RcYv5x6gZTA) |
| Почему мы откладываем, даже когда от этого плохо | TED-Ed | 5:46 | [Смотреть](https://www.youtube.com/watch?v=FWTNMzK9vG4) |

## Познавательное (Education): 15

| Видео | Канал | Длительность | Ссылка |
| --- | --- | --- | --- |
| Оптимистичный нигилизм | Kurzgesagt – In a Nutshell | 7:26 | [Смотреть](https://www.youtube.com/watch?v=MBRqu0YOH14) |
| Как работают большие языковые модели — коротко | 3Blue1Brown | 7:58 | [Смотреть](https://www.youtube.com/watch?v=LPZh9BOjkQs) |
| Что такое нейронная сеть на самом деле | 3Blue1Brown | 18:40 | [Смотреть](https://www.youtube.com/watch?v=aircAruvnKk) |
| Большинство научных публикаций ошибочны? | Veritasium | 12:22 | [Смотреть](https://www.youtube.com/watch?v=42QuXLucH3Q) |
| Человек, который случайно погубил больше всех людей в истории | Veritasium | 24:57 | [Смотреть](https://www.youtube.com/watch?v=IV3dnLzthDA) |
| Какова скорость темноты? | Vsauce | 13:32 | [Смотреть](https://www.youtube.com/watch?v=JTvcpdfGUtQ) |
| Что случилось с лошадьми, происходит с нами | CGP Grey | 15:01 | [Смотреть](https://www.youtube.com/watch?v=7Pq-S557XQU) |
| 10 «фактов», которые все знают, но это неправда | CGP Grey | 3:59 | [Смотреть](https://www.youtube.com/watch?v=SCzXZfNIu3A) |
| Как стресс влияет на мозг | TED-Ed | 4:16 | [Смотреть](https://www.youtube.com/watch?v=WuyPuH9ojCE) |
| Чем полезен мозг, знающий два языка | TED-Ed | 5:04 | [Смотреть](https://www.youtube.com/watch?v=MMmOLN5zBLY) |
| Самый безумный факт, который я знаю | Mark Rober | 1:00 | [Смотреть](https://www.youtube.com/watch?v=egbIh5aic-k) |
| Как обмануть собственный мозг | Mark Rober | 1:09 | [Смотреть](https://www.youtube.com/watch?v=eW8ZNkuLhZw) |
| Как измерить высоту обрыва с помощью камня | Mark Rober | 0:46 | [Смотреть](https://www.youtube.com/watch?v=7x7SF83eh9M) |
| Зачем SpaceX строит Starlink | Real Engineering | 15:41 | [Смотреть](https://www.youtube.com/watch?v=giQ8xEWjnBs) |
| Почему энергосеть всё сложнее балансировать | Tom Scott | 16:21 | [Смотреть](https://www.youtube.com/watch?v=NBXu6Z9Fw_M) |
