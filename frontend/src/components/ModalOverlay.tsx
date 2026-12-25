import { motion } from 'framer-motion'

interface ModalOverlayProps {
  onClick: () => void
}

// Backdrop de modal optimizado:
// - El blur vive en una capa ESTÁTICA (no se anima) → se renderiza una vez.
// - El motion.div solo anima opacity → compositing puro, sin recalcular blur.
// Esto evita los bajones de FPS al abrir/cerrar modales.
export function ModalOverlay({ onClick }: ModalOverlayProps) {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.35)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14 }}
        onClick={onClick}
      />
    </div>
  )
}
