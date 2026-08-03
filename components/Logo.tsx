'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'

const LOGO_URL =
  'https://dibikpzfbcaedlmsocji.supabase.co/storage/v1/object/public/media/logo%20linha%20reta.png'

type Props = {
  size?: number
  variant?: 'light' | 'dark'   // mantido por compatibilidade com as chamadas existentes
  className?: string
  animate?: boolean
  /**
   * Zoom para "comer" as margens transparentes do PNG.
   * 1 = imagem inteira (com as margens). Aumente até a logo preencher o círculo.
   * Ajuste fino: mude só este número. Ex.: 1.25, 1.4, 1.6
   */
  scale?: number
  /** Deslocamento horizontal em % caso a margem seja assimétrica (ex.: -4 move p/ esquerda) */
  offsetX?: number
  /** Deslocamento vertical em % caso a margem do topo seja diferente da de baixo */
  offsetY?: number
}

export default function Logo({
  size    = 40,
  variant = 'light',
  className = '',
  animate = true,
  scale   = 1.32,
  offsetX = 0,
  offsetY = 0,
}: Props) {
  const inner = (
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