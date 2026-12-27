import { activeEvents } from "@app/rules"
import { Check } from "lucide-react"
import { useCallback, useState, type ReactNode } from "react"

import { version } from "../../package.json"

import { Cat, type Trick } from "@/components/cat"
import { DownloadButton } from "@/components/download-button"
import { FittingRoom } from "@/components/fitting-room"
import { Gifts } from "@/components/gifts"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { downloadUrl } from "@/lib/download"
import { fittingOf, outfit } from "@/lib/fitting"
import { useMedia } from "@/lib/use-media"
import { cn } from "cn"

const MAC = downloadUrl(import.meta.env.VITE_MAC_DOWNLOAD_URL)
const WINDOWS = downloadUrl(import.meta.env.VITE_WINDOWS_DOWNLOAD_URL)
const NEWS = "https://github.com/lixelv/little-kitty/releases/latest"
const WIDTH = "mx-auto w-full max-w-5xl px-5 sm:px-8"

/** By the date, as in the app: in December it wears the hat. */
const TODAY = [...activeEvents([], new Date())]
const { wear: WEAR, kind: KIND } = outfit(fittingOf(TODAY))

const TRICKS: { id: Trick; mouse: string; touch?: string; what: string; className?: string }[] = [
  { id: "type", mouse: "Печатай", touch: "Тапай по клавиатуре", what: "Лапы бьют по клавишам вместе с тобой." },
  { id: "look", mouse: "Двигай курсор", what: "Котик следит за ним взглядом." },
  { id: "ear", mouse: "Нажми кнопку мыши", what: "Ушко с той же стороны прижмётся." },
  { id: "pet", mouse: "Погладь по голове", what: "Поводи курсором туда-сюда, и котик зажмурится." },
  { id: "burn", mouse: "Печатай быстро", touch: "Тапай быстро", what: KIND === "snow" ? "Через несколько секунд пойдёт снег." : "Через несколько секунд он загорится.", className: "motion-reduce:hidden" },
]

function Hero() {
  // The other way round than in the app: here the page itself is behind the cat, and a black one is lost on black.
  const light = useMedia("(prefers-color-scheme: dark)")
  const [done, setDone] = useState<ReadonlySet<Trick>>(new Set())
  const onTrick = useCallback((trick: Trick) => setDone((old) => (old.has(trick) ? old : new Set(old).add(trick))), [])

  return (
    <header>
      {/* The line under this block is the desk the cat sits at. */}
      <div className="border-b">
        <div className={cn(WIDTH, "grid items-end gap-x-12 pt-14 md:min-h-[min(78svh,44rem)] md:grid-cols-[1fr_auto]")}>
          <div className="md:self-center md:pb-8">
            <h1 className="text-5xl font-semibold tracking-[-0.03em] sm:text-7xl lg:text-8xl">LittleKitty</h1>
            <p className="mt-4 max-w-md text-xl text-balance text-muted-foreground sm:text-2xl">Котик, который живёт на твоём компьютере.</p>
            <Downloads />
            <p className="mt-4 text-sm text-muted-foreground">
              Бесплатно. Нужны macOS 14.2+ и Apple Silicon или 64-битная Windows 10 либо 11.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Версия {version}.{" "}
              <a href={NEWS} className="text-foreground underline underline-offset-4">
                Что нового
              </a>
            </p>
          </div>
          <Cat wear={WEAR} kind={KIND} light={light} coat={null} onTrick={onTrick} className="w-[198px] justify-self-center md:w-[330px] lg:w-[374px]" />
        </div>
      </div>
      <ul className={cn(WIDTH, "grid gap-x-8 gap-y-6 py-8 sm:grid-cols-2 lg:grid-cols-5")}>
        {TRICKS.map(({ id, mouse, touch, what, className }) => (
          <li key={id} className={cn(className, !touch && "pointer-coarse:hidden")}>
            <p className="flex items-center gap-1.5 font-medium">
              <span className={cn(touch && "pointer-coarse:hidden")}>{mouse}</span>
              {touch && <span className="hidden pointer-coarse:inline">{touch}</span>}
              {done.has(id) && <Check aria-label="получилось" className="size-4 text-success" />}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{what}</p>
          </li>
        ))}
      </ul>
    </header>
  )
}

function Fitting() {
  return (
    <Section title="Переодевается сам" lead="Котик замечает праздники, зиму и музыку. Примерь на него всё, что у него есть.">
      <FittingRoom today={TODAY} />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        В приложении сезонные вещи, наушники, снег и красное пламя есть с самого начала. Что и когда надевать, выбирается в настройках.
      </p>
    </Section>
  )
}

function Prizes() {
  return (
    <Section title="Новое приходит в коробке" lead="Чем больше ты печатаешь, тем больше у котика вещей. Выбери любую и посмотри, как он её получит.">
      <Gifts />
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Считается только время, когда ты и правда печатаешь: 20 нажатий за минуту это целая минута, и больше за неё не набрать. Другие цвета и виды приходят отдельно.
      </p>
    </Section>
  )
}

const PRIVACY = [
  { title: "Нажатия не сохраняются", text: "Котик узнаёт о нажатии, двигает лапой и забывает. Ни клавиши, ни слова, ни их число в файл не попадают. Записывается только, сколько минут ты печатал и что за это открылось." },
  { title: "Пароли", text: "Когда ты вводишь пароль, на Mac система скрывает нажатия и от котика." },
  {
    title: "Нажатия не уходят в интернет",
    text: "В сеть приложение выходит только за новой версией: спрашивает у GitHub, не вышла ли она, и скачивает её, если ты нажмёшь «Обновить». Эта страница тоже никуда не отправляет то, что ты здесь печатаешь.",
  },
  { title: "Звук никто не слушает", text: "Котик только спрашивает у системы, играет ли сейчас какая-то программа. Сам звук он не записывает." },
]

function Privacy() {
  return (
    <Section title="Всё остаётся на твоём компьютере" lead="Чтобы печатать вместе с тобой, котику нужно знать, какая клавиша нажата.">
      <dl className="grid gap-8 md:grid-cols-2">
        {PRIVACY.map(({ title, text }) => (
          <div key={title}>
            <dt className="font-medium">{title}</dt>
            <dd className="mt-2 text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

const SYSTEMS = { mac: "macOS", windows: "Windows" }
type System = keyof typeof SYSTEMS

const STEPS: Record<System, { title: string; text: string }[]> = {
  mac: [
    { title: "Перетащи в «Программы»", text: "Открой скачанный файл и перенеси LittleKitty в папку «Программы»." },
    {
      title: "Разреши первый запуск",
      text: "Приложение не проверено Apple, поэтому macOS сначала откажется его открывать. Закрой предупреждение, зайди в «Системные настройки», «Конфиденциальность и безопасность» и внизу нажми «Все равно открыть». Это нужно один раз.",
    },
    {
      title: "Включи «Мониторинг ввода»",
      text: "Он там же, в «Конфиденциальности и безопасности». Без него котик живёт и следит за курсором, но не печатает.",
    },
  ],
  windows: [
    { title: "Запусти установщик", text: "Открой скачанный файл LittleKitty-setup.exe. Права администратора не нужны." },
    {
      title: "Разреши первый запуск",
      text: "У приложения нет платной подписи, поэтому Windows может показать синее окно с предупреждением. Нажми «Подробнее», затем «Выполнить в любом случае».",
    },
  ],
}

function Install() {
  const [system, setSystem] = useState<System>(() => (/Windows/.test(navigator.userAgent) ? "windows" : "mac"))
  return (
    <Section title="Как поселить" lead="Пара шагов, и он сидит поверх всех окон. Перетащи его, куда удобно: место он запомнит.">
      <ToggleGroup type="single" variant="outline" spacing={0} aria-label="Система" value={system} onValueChange={(next) => next && setSystem(next as System)} className="mb-6">
        {Object.entries(SYSTEMS).map(([id, name]) => (
          <ToggleGroupItem key={id} value={id}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ol className="divide-y border-y">
        {STEPS[system].map(({ title, text }, i) => (
          <li key={title} className="grid gap-x-8 gap-y-1 py-6 md:grid-cols-[1.5rem_16rem_1fr]">
            <span aria-hidden className="font-mono text-muted-foreground">
              {i + 1}
            </span>
            <h3 className="font-medium">{title}</h3>
            <p className="max-w-prose text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
      <Downloads />
    </Section>
  )
}

function Downloads() {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <DownloadButton system="Mac" url={MAC} />
      <DownloadButton system="Windows" url={WINDOWS} />
    </div>
  )
}

function Section({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <section className="border-t">
      <div className={cn(WIDTH, "py-16 sm:py-24")}>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
        <p className="mt-3 mb-10 max-w-xl text-lg text-pretty text-muted-foreground">{lead}</p>
        {children}
      </div>
    </section>
  )
}

export function App() {
  return (
    <main>
      <Hero />
      <Fitting />
      <Prizes />
      <Privacy />
      <Install />
    </main>
  )
}
