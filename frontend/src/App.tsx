import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { KalenEvent, PendingChangeItem, SyncDomain, View } from '@/types'
import { useSyncSettings } from '@/hooks/useSyncSettings'
import type { AppliedSummary } from '@/hooks/useSyncedCollection'
import { useEvents } from '@/store/useEvents'
import { usePeriods } from '@/store/usePeriods'
import { useSchedule } from '@/store/useSchedule'
import { useToast } from '@/hooks/useToast'
import { BottomNav } from '@/components/BottomNav'
import { HomeView } from '@/components/HomeView'
import { CalendarView } from '@/components/CalendarView'
import { ScheduleView } from '@/components/ScheduleView'
import { SyncView } from '@/components/SyncView'
import { SettingsView } from '@/components/SettingsView'
import { NotificationsView } from '@/components/NotificationsView'
import { EventModal } from '@/components/EventModal'
import { sendSystemNotification } from '@/lib/platform'

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit:    { opacity: 0 },
}

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export default function App() {
  const [view, setView] = useState<View>('home')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<KalenEvent | null>(null)
  const [modalDate, setModalDate] = useState<string | undefined>()
  const [returnView, setReturnView] = useState<View>('settings')

  const { show: showToast, ToastContainer } = useToast()
  const syncSettings = useSyncSettings()
  const { connection, sync } = syncSettings

  const notifyApplied = useCallback((summary: AppliedSummary) => {
    if (summary.applied <= 0) return
    const message = summary.pending
      ? `${summary.applied} cambio${summary.applied !== 1 ? 's' : ''} espera${summary.applied !== 1 ? 'n' : ''} tu decisión`
      : `${summary.added} nuevo${summary.added !== 1 ? 's' : ''} · ${summary.updated} actualizado${summary.updated !== 1 ? 's' : ''} · ${summary.deleted} eliminado${summary.deleted !== 1 ? 's' : ''}`
    showToast(summary.pending ? `🔔 ${message}` : `📥 ${message}`, 'info')
    if (document.visibilityState !== 'visible') sendSystemNotification('Kalen', message)
  }, [showToast])

  const {
    events, addEvent, updateEvent, deleteEvent, clearAll, importEvents, pendingEvents, pendingDeleted,
    applyPending: applyEventPending, dismissPending: dismissEventPending, syncNow: syncEventsNow,
  } = useEvents(connection, notifyApplied)
  const {
    activePeriods, addPeriod, updatePeriod, deletePeriod,
    pending: periodPending, applyPending: applyPeriodPending, dismissPending: dismissPeriodPending, syncNow: syncPeriodsNow,
  } = usePeriods(connection, notifyApplied)
  const {
    blocks, config: scheduleConfig, addBlock, updateBlock, deleteBlock, updateConfig,
    pending: schedulePending, applyPending: applySchedulePending, dismissPending: dismissSchedulePending, syncNow: syncScheduleNow,
  } = useSchedule(connection, notifyApplied)

  const handleSyncNow = useCallback(async () => {
    await Promise.all([
      syncEventsNow(),
      syncPeriodsNow(),
      syncScheduleNow(),
    ])
  }, [syncEventsNow, syncPeriodsNow, syncScheduleNow])

  const pendingItems = useMemo<PendingChangeItem[]>(() => {
    const items: PendingChangeItem[] = []
    for (const event of pendingEvents) {
      items.push({
        key: `events:${event.id}`, domain: 'events', id: event.id, kind: 'upsert',
        label: event.title, detail: event.date + (event.time ? ` · ${event.time}` : ''),
      })
    }
    for (const id of Object.keys(pendingDeleted)) {
      items.push({
        key: `events:${id}`, domain: 'events', id, kind: 'delete',
        label: 'Evento eliminado en el servidor', detail: 'Se quitará de este dispositivo',
      })
    }
    for (const period of periodPending?.upserts ?? []) {
      items.push({
        key: `periods:${period.id}`, domain: 'periods', id: period.id, kind: 'upsert',
        label: period.title, detail: `${period.start} → ${period.end}`,
      })
    }
    for (const id of Object.keys(periodPending?.deleted ?? {})) {
      items.push({
        key: `periods:${id}`, domain: 'periods', id, kind: 'delete',
        label: 'Período eliminado en el servidor',
      })
    }
    for (const block of schedulePending?.upserts ?? []) {
      items.push({
        key: `schedule:${block.id}`, domain: 'schedule', id: block.id, kind: 'upsert',
        label: block.subject, detail: `${DAY_NAMES[block.day]} · ${block.startTime}–${block.endTime}`,
      })
    }
    for (const id of Object.keys(schedulePending?.deleted ?? {})) {
      items.push({
        key: `schedule:${id}`, domain: 'schedule', id, kind: 'delete',
        label: 'Bloque eliminado en el servidor',
      })
    }
    return items
  }, [pendingEvents, pendingDeleted, periodPending, schedulePending])

  const handleApplyPending = useCallback((selectedKeys: string[]) => {
    const selected = new Set(selectedKeys)
    const byDomain: Record<SyncDomain, string[]> = { events: [], periods: [], schedule: [] }
    for (const item of pendingItems) {
      if (selected.has(item.key)) byDomain[item.domain].push(item.id)
    }
    applyEventPending(byDomain.events)
    applyPeriodPending(byDomain.periods)
    applySchedulePending(byDomain.schedule)
  }, [pendingItems, applyEventPending, applyPeriodPending, applySchedulePending])

  const handleDismissPending = useCallback((selectedKeys: string[]) => {
    const selected = new Set(selectedKeys)
    const byDomain: Record<SyncDomain, string[]> = { events: [], periods: [], schedule: [] }
    for (const item of pendingItems) {
      if (selected.has(item.key)) byDomain[item.domain].push(item.id)
    }
    dismissEventPending(byDomain.events)
    dismissPeriodPending(byDomain.periods)
    dismissSchedulePending(byDomain.schedule)
  }, [pendingItems, dismissEventPending, dismissPeriodPending, dismissSchedulePending])

  const openNotifications = useCallback((from: 'sync' | 'settings') => {
    setReturnView(from)
    setView('notifications')
  }, [])

  const openAdd = useCallback((date?: string) => { setEditingEvent(null); setModalDate(date); setModalOpen(true) }, [])
  const openEdit = useCallback((event: KalenEvent) => { setEditingEvent(event); setModalDate(undefined); setModalOpen(true) }, [])
  const closeModal = useCallback(() => setModalOpen(false), [])

  useEffect(() => {
    const handler = (): boolean => {
      if (modalOpen) { closeModal(); return true }
      if (view === 'notifications') { setView(returnView); return true }
      if (view !== 'home') { setView('home'); return true }
      return false
    }
    const host = window as unknown as { kalenHandleBack?: () => boolean }
    host.kalenHandleBack = handler
    return () => { if (host.kalenHandleBack === handler) delete host.kalenHandleBack }
  }, [modalOpen, closeModal, view, returnView])

  const handleSave = useCallback((data: Omit<KalenEvent, 'id' | 'created' | 'updated'>) => {
    if (editingEvent) { updateEvent(editingEvent.id, data); showToast('✅ Evento actualizado', 'success') }
    else { addEvent(data); showToast('🎉 Evento agregado', 'success') }
  }, [editingEvent, updateEvent, addEvent, showToast])

  const handleDelete = useCallback((id: string) => {
    deleteEvent(id)
    showToast('Evento eliminado', 'info')
  }, [deleteEvent, showToast])

  const goCalendar = useCallback(() => setView('calendar'), [])

  const scheduleEvents = useMemo(() => events.filter(event => event.scope === 'schedule'), [events])

  const views: Record<View, React.ReactNode> = {
    home: (
      <HomeView
        events={events}
        periods={activePeriods}
        onAdd={openAdd}
        onEdit={openEdit}
        onDelete={handleDelete}
        onNavigateCalendar={goCalendar}
        onAddPeriod={addPeriod}
        onUpdatePeriod={updatePeriod}
        onDeletePeriod={deletePeriod}
      />
    ),
    calendar: <CalendarView events={events} onAdd={openAdd} onEdit={openEdit} onDelete={handleDelete} />,
    schedule: (
      <ScheduleView
        blocks={blocks}
        config={scheduleConfig}
        events={scheduleEvents}
        onAddBlock={addBlock}
        onUpdateBlock={updateBlock}
        onDeleteBlock={deleteBlock}
        onUpdateConfig={updateConfig}
        onAddEvent={addEvent}
        onEditEvent={openEdit}
        onDeleteEvent={handleDelete}
      />
    ),
    sync: (
      <SyncView
        sync={sync}
        owner={syncSettings.owner}
        hasToken={syncSettings.hasToken}
        onSetServerUrl={syncSettings.setServerUrl}
        onSelectServer={syncSettings.selectServer}
        onTestConnection={syncSettings.testConnection}
        onSyncNow={handleSyncNow}
        onOpenNotifications={() => openNotifications('sync')}
        onApplyPending={handleApplyPending}
        pendingItems={pendingItems}
        pendingCount={pendingItems.length}
        onDiscover={syncSettings.discover}
        onCancelDiscovery={syncSettings.cancelDiscovery}
        onPair={syncSettings.pairWithServer}
        onUnpair={syncSettings.unpair}
        onRequestNotifications={syncSettings.requestNotificationPermission}
        showToast={showToast}
      />
    ),
    settings: (
      <SettingsView
        events={events}
        onClearAll={clearAll}
        showToast={showToast}
        syncMode={sync.mode}
        onSetSyncMode={syncSettings.setSyncMode}
        pendingCount={pendingItems.length}
        onOpenNotifications={() => openNotifications('settings')}
        onRequestNotifications={syncSettings.requestNotificationPermission}
        onImportEvents={importEvents}
      />
    ),
    notifications: (
      <NotificationsView
        pendingItems={pendingItems}
        onAccept={handleApplyPending}
        onDiscard={handleDismissPending}
        onBack={() => setView(returnView)}
      />
    ),
  }

  return (
    <div className="min-h-dvh relative noise-overlay" style={{ background: 'var(--bg-base)', transition: 'background-color 0.3s ease' }}>
      <ToastContainer />

      <main className="app-main mx-auto w-full max-w-lg md:max-w-none relative z-10 md:pl-24 md:pr-6 lg:pl-28 lg:pr-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.12, ease: 'easeOut' }} style={{ willChange: 'opacity' }}>
            {views[view]}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav current={view} onChange={setView} syncConnected={sync.connected} pendingCount={pendingItems.length} />
      <EventModal open={modalOpen} initialDate={modalDate} event={editingEvent} onSave={handleSave} onClose={closeModal} />
    </div>
  )
}
