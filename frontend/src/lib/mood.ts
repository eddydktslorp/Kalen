// Frases dinámicas para el Home según la carga de la semana y del día.
// Tono juguetón, con consejos divertidos. Sin marcar género.

import type { KalenEvent } from '@/types'

export type LoadLevel = 'empty' | 'light' | 'balanced' | 'busy' | 'heavy'

function startOfWeek(d: Date): Date {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7 // lunes = 0
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - day)
  return x
}

function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getWeekStats(events: KalenEvent[], now: Date = new Date()) {
  const monday = startOfWeek(now)
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6)
  const startKey = dateKey(monday)
  const endKey = dateKey(sunday)
  const todayKey = dateKey(now)

  const weekEvents = events.filter(e => e.date >= startKey && e.date <= endKey)
  const todayEvents = events.filter(e => e.date === todayKey)

  const remainingDays = 7 - ((now.getDay() + 6) % 7)
  const remainingWeekEvents = weekEvents.filter(e => e.date >= todayKey)

  return {
    weekCount: weekEvents.length,
    todayCount: todayEvents.length,
    remainingDays,
    remainingCount: remainingWeekEvents.length,
    avgPerRemainingDay: remainingWeekEvents.length / Math.max(1, remainingDays),
  }
}

function levelFromWeek(stats: ReturnType<typeof getWeekStats>): LoadLevel {
  const { weekCount, avgPerRemainingDay, remainingCount } = stats
  if (weekCount === 0) return 'empty'
  if (weekCount <= 2) return 'light'
  if (avgPerRemainingDay >= 2.5 || remainingCount >= 12) return 'heavy'
  if (avgPerRemainingDay >= 1.5 || weekCount >= 8) return 'busy'
  return 'balanced'
}

const PHRASES: Record<LoadLevel, string[]> = {
  empty: [
    'Semana vacía: oficialmente tienes permiso de no hacer nada. Aprovecha.',
    'Cero eventos. Tu yo del futuro te agradece el descanso.',
    'Agenda en blanco: un lienzo para tu siesta profesional.',
    'Nada en el calendario. Es el momento perfecto para ese hobby que abandonaste.',
    'Semana libre. Respira hondo y finge que tienes plan.',
    'Sin pendientes: hora de ordenar la galería del celular, o no.',
    'Calendario vacío: si te aburres, es culpa tuya.',
    'Cero planes. El sofá y tú tienen una cita pendiente.',
    'Nada por hacer: date el lujo de perder el tiempo.',
    'Semana despejada. Aprovecha para inventarte una excusa y salir a caminar.',
    'Sin eventos: buen momento para dormir como si fuera fin de semana.',
    'Agenda libre. Las plantas necesitan que las mires de vez en cuando.',
    'Nada pendiente: hoy puedes procastinar sin culpa.',
    'Semana tranquila: si te aburres, aprende un truco nuevo.',
    'Cero compromisos. Es tu momento de ser un poco egocéntrico (en el buen sentido).',
    'Sin planes: cocina algo raro y publica foto.',
    'Semana en calma: ideal para reordenar la lista de reproducción.',
    'Nada en el radar. Aprovecha para terminar esa serie pendiente.',
    'Agenda vacía: buen día para reorganizar el escritorio y sentirte productivo.',
    'Sin eventos: tu cama te está esperando, no la decepciones.',
  ],
  light: [
    'Semana ligera: podrías hasta almorzar sin prisa. Poder, se puede.',
    'Pocos eventos. Suficiente para sentirte útil, poco para estresarte.',
    'Agenda suave: ve con calma y gana el día.',
    'Semana tranquila. Si te sobra tiempo, domina un nuevo récord.',
    'Poco por hacer. Aprovecha para adelantar tareas y lucirte después.',
    'Semana amable: un café de más no hace daño.',
    'Pocos planes: el margen de error está de tu lado.',
    'Semana ligera. Ideal para esos pendientes que llevas posponiendo.',
    'Con calma: la semana viene suave, como pan caliente.',
    'Agenda relajada. Date permiso de terminar temprano.',
    'Pocos eventos: buen momento para empezar ese libro.',
    'Semana sin prisa. Disfruta el pequeño lujo de estar al día.',
    'Poco cargada: puedes decir "sí" a un plan improvisado.',
    'Semana suave. Aprovecha para poner orden en tu escritorio.',
    'Pocas cosas: es tu oportunidad de vernir como alguien organizado.',
    'Semana ligera. Si te sobra energía, quema la con algo bonito.',
    'Con espacio de sobra: ve despacio y disfruta.',
    'Agenda ligera: perfecta para un capricho de última hora.',
    'Semana amable. Aprovecha para mimar tu tiempo libre.',
    'Pocos compromisos: podrías empezar un curso y sentirte genial.',
  ],
  balanced: [
    'Semana equilibrada: ni mucho ni poco. El punto dulce.',
    'Ritmo constante: suficiente para sentirte productivo, poco para quejarte.',
    'Agenda balanceada. Organízate y parecerás alguien que sabe lo que hace.',
    'Semana a buen ritmo: ni sprint ni maratón, un trotecito.',
    'Buen balance. Reparte bien los días y nadie notará tu estrés.',
    'Semana con lo justo. Prioriza y te sobrará tiempo para algo rico.',
    'Equilibrio a la vista: un día a la vez y listo.',
    'Semana dinámica pero manejable. Planifica y siéntete el dueño del calendario.',
    'Lo necesario para no aburrirte ni saturarte. El combo ideal.',
    'Semana moderada. Si te organizas, hasta te sobra tiempo para un pasatiempo.',
    'Ritmo estable: avanza sin prisa y sin pausa, como dicen por ahí.',
    'Agenda balanceada. El secreto es no dejarlo todo para el último día.',
    'Semana a buen paso: respira, planifica y disfruta.',
    'Equilibrio justo. Reparte tu energía y te sobrará sonrisa.',
    'Semana en balance: ni te relajes ni te agobies.',
    'Buen balance. Mantén el paso y come algo decente en el camino.',
    'Semana moderada. Prioriza bien y el resto sale solo.',
    'Ritmo equilibrado: aprovecha cada día y agradece que no es la locura.',
    'Agenda balanceada. Organiza y luego date un respiro merecido.',
    'Semana en equilibrio. Ve paso a paso y no olvides hidratarte.',
  ],
  busy: [
    'Semana movida: prioriza lo importante y negocia con lo urgente.',
    'Vienen días cargados. Organiza y respira: el caos se doma con lista.',
    'Semana con bastante actividad: respira y ve paso a paso.',
    'Agenda ocupada: saca lo urgente primero y luego te luces.',
    'Semana intensa pero manejable. Descansos cortos, como recargas de batería.',
    'Bastante por hacer: divide y conquista, que nadie te quite la corona.',
    'Semana ajetreada: hidrátate y estira, tu espalda te lo agradecerá.',
    'Varios pendientes: prioriza y verás que en realidad todo sale.',
    'Semana con mucho movimiento. Ve con método y calma.',
    'Agenda llena: recuerda que descansar también es parte del trabajo.',
    'Semana movida. Un paso a la vez y sin mirar atrás.',
    'Días llenos: organiza bien cada jornada y deja algo de margen.',
    'Semana con bastante ajetreo. Prioriza y déjate de perfeccionismos.',
    'Agenda ocupada. Empieza por lo urgente y celebra lo que completes.',
    'Semana intensa. Tómate pausas cortas y algo rico de vez en cuando.',
    'Bastante por hacer: divide y avanza, que el tiempo vuela.',
    'Semana ajetreada. Cuida tu energía: es tu recurso más valioso.',
    'Varios pendientes: prioriza y fluye, no todo pesa lo mismo.',
    'Semana con mucho movimiento. Ve con calma y método.',
    'Agenda llena. Descansar no es opcional, es parte del plan.',
  ],
  heavy: [
    'Semana muy cargada: respira, prioriza y no te sobrecargues.',
    'Mucho trabajo: una cosa a la vez, que la multitarea es un mito.',
    'Semana intensa. Cuida tu energía y pide apoyo si lo necesitas.',
    'Días exigentes: organización es tu mejor aliada.',
    'Semana a tope: respira entre tareas, que el aire también trabaja.',
    'Mucho por hacer: divide, descansa y avanza. En ese orden.',
    'Semana retadora: celebra cada pequeña victoria, hasta la más tonta.',
    'Agenda muy llena: empieza por lo esencial y suelta el resto sin culpa.',
    'Semana fuerte. El descanso también es parte del trabajo, apréndetelo.',
    'Días exigentes: ve con calma y foco, el caos no ayuda.',
    'Semana muy cargada: prioriza y date permiso de decir que no.',
    'Mucho trabajo: una cosa a la vez y sin culpa por lo que no puedas.',
    'Semana intensa. Cuida tu energía: las pilas también se gastan.',
    'Días exigentes: organización y calma, el dúo invencible.',
    'Semana a tope: respira entre tareas y no te olvides de comer.',
    'Mucho por hacer: divide y descansa, que nadie aguanta al 100% siempre.',
    'Semana retadora: cada logro cuenta, por pequeño que parezca.',
    'Agenda muy llena: suelta lo no esencial y siente el alivio.',
    'Semana fuerte: descansar también cuenta como avanzar.',
    'Días exigentes: foco, calma y algo rico para recargar.',
  ],
}

const TODAY_PHRASES: Record<'none' | 'few' | 'many', string[]> = {
  none: [
    'Hoy pinta tranquilo: no hay nada, así que relájate.',
    'Hoy sin pendientes: permiso oficial para no hacer nada.',
    'Día libre por delante. Aprovecha para dormir una siesta de calidad.',
    'Hoy la agenda está despejada. Disfruta sin culpa.',
    'Sin eventos hoy: date un capricho, te lo ganaste.',
    'Hoy no hay nada: es el momento perfecto para esa serie pendiente.',
    'Día en calma. Si te aburres, aprende algo inútil y divertido.',
    'Hoy toca cuidarte: sin planes, sin prisas.',
    'Agenda vacía hoy. El mundo es tuyo (o al menos tu tarde).',
    'Hoy sin planes: tú decides si el día es productivo o no.',
  ],
  few: [
    'Hoy tienes un par de cosas: suficiente para sentirte útil.',
    'Hoy pinta ligero: un evento aquí, otro allá, nada grave.',
    'Unos cuantos eventos hoy, nada del otro mundo.',
    'Hoy hay poco movimiento: ve con calma y a tu ritmo.',
    'Día suave por delante: aprovecha los huecos para algo rico.',
    'Hoy con pocas cosas: buen ritmo para tachar pendientes.',
    'Día tranquilo con un par de citas. Nada que no se pueda con café.',
    'Hoy pinta amable: lo justo para estar activo.',
    'Pocos eventos hoy: tiempo de sobra para un descanso.',
    'Hoy con poco: disfruta el ritmo pausado.',
  ],
  many: [
    'Hoy tienes varios eventos: mucha suerte y buen café.',
    'Día movido hoy: organízate y dale, tú puedes.',
    'Hoy viene cargado: respira y paso a paso.',
    'Mucho por hacer hoy: ánimo y algo de azúcar de por medio.',
    'Hoy toca moverse: suerte con todo y no olvides hidratarte.',
    'Día con bastante actividad: ve con energía y paciencia.',
    'Hoy vienen varias cosas: calma, foco y un buen almuerzo.',
    'Día intenso por delante: mucha suerte, la vas a necesitar (y la tienes).',
    'Hoy con mucho movimiento: organízate y celebra cada victoria.',
    'Día lleno: paso a paso y respira profundo cuando se pueda.',
  ],
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length]
}

export function getMoodPhrase(events: KalenEvent[], now: Date = new Date()): string {
  const stats = getWeekStats(events, now)
  const weekLevel = levelFromWeek(stats)
  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000)
  const seed = dayOfYear * 31 + stats.weekCount * 7 + stats.todayCount * 13

  if (stats.todayCount >= 4) return pick(TODAY_PHRASES.many, seed)
  if (stats.todayCount >= 1 && stats.todayCount <= 3 && weekLevel === 'empty') return pick(TODAY_PHRASES.few, seed)
  if (stats.todayCount === 0 && weekLevel !== 'empty') return pick(TODAY_PHRASES.none, seed)
  return pick(PHRASES[weekLevel], seed)
}
