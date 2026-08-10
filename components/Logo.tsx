'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'

// ?v=N força o CDN/Next a buscar a versão nova (mesma URL, arquivo atualizado)
// v=3: recomprimido de 4.93MB pra ~87KB (era o que derrubava /_next/image com 500)
const LOGO_URL =
  'https://dibikpzfbcaedlmsocji.supabase.co/storage/v1/object/public/media/logo%20linha%20reta.png?v=3'

type Props = {
  size?: number
  variant?: 'light' | 'dark'   // mantido por compatibilidade
  className?: string
  animate?: boolean

  /** Logo já vem recortada — scale 1. Ajuste só se sobrar/faltar borda. */
  scale?: number
  offsetX?: number
  offsetY?: number

  /**
   * Fundo atrás da logo para contraste sobre a barra escura.
   *  'none' | 'frost' (vidro fosco) | 'solid' | 'glow'
   */
  backdrop?: 'none' | 'frost' | 'solid' | 'glow'
  backdropOpacity?: number
  backdropRGB?: string
  backdropPadding?: number
}

export default function Logo({
  size = 40,
  variant = 'light',
  className = '',
  animate = true,
  scale = 1,
  offsetX = 0,
  offsetY = 0,
  backdrop = 'frost',
  backdropOpacity = 0.92,
  backdropRGB = '255,255,255',
  backdropPadding = 4,
}: Props) {

  const discSize = size + backdropPadding * 2

  const backdropStyle: React.CSSProperties =
    backdrop === 'frost'
      ? {
          background: `rgba(${backdropRGB},${backdropOpacity})`,
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          border: `1px solid rgba(${backdropRGB},0.5)`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
        }
      : backdrop === 'solid'
      ? {
          background: `rgba(${backdropRGB},${backdropOpacity})`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
        }
      : backdrop === 'glow'
      ? {
          background: `radial-gradient(circle, rgba(${backdropRGB},${backdropOpacity}) 0%, rgba(${backdropRGB},0) 70%)`,
          filter: 'blur(6px)',
        }
      : {}

  const inner = (
    <div className="relative inline-flex items-center justify-center" style={{ width: discSize, height: discSize }}>
      {backdrop !== 'none' && (
        <div className="absolute inset-0 rounded-full pointer-events-none" style={backdropStyle} />
      )}

      <div
        className={`relative overflow-hidden rounded-full ${className}`}
        style={{ width: size, height: size }}
        aria-label="Linha Reta Turismo"
      >
        <Image
          src={LOGO_URL}
          alt="Linha Reta Turismo"
          fill
          priority
          sizes={`${size}px`}
          style={{
            objectFit: 'contain',
            transform: `scale(${scale}) translate(${offsetX}%, ${offsetY}%)`,
            transformOrigin: 'center',
          }}
        />
      </div>
    </div>
  )

  if (!animate) return inner

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
      whileHover={{ scale: 1.06, rotate: 2 }}
      style={{ display: 'inline-flex' }}
    >
      {inner}
    </motion.div>
  )
}