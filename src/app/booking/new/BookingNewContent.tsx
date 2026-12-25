'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowLeft, Check, Plus } from 'lucide-react'
import Link from 'next/link'
import { getMyPets, createPet } from '@/lib/actions/pet'
import { createBooking } from '@/lib/actions/booking'

const inputCls =
  'w-full px-4 py-3 bg-surface-2 border border-surface-3 rounded-xl font-sans text-sm text-ink ' +
  'focus:outline-none focus:border-rose/50 focus:bg-white transition-all duration-200 placeholder:text-ink-faint'

const SERVICE_OPTIONS = [
  { value: 'HOME_BOARDING', label: '寄养', labelEn: 'Home Boarding', desc: '猫咪住在我家' },
  { value: 'HOME_SITTING', label: '上门陪住', labelEn: 'Home Sitting', desc: '我住到你家' },
  { value: 'DROP_IN_VISIT', label: '上门喂养', labelEn: 'Drop-in Visits', desc: '定期上门照料' },
]

interface Pet { id: string; name: string; breed: string | null }

export default function NewBookingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [pets, setPets] = useState<Pet[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [serviceType, setServiceType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedPetIds, setSelectedPetIds] = useState<string[]>([])
  const [specialNeeds, setSpecialNeeds] = useState('')
  const [showAddPet, setShowAddPet] = useState(false)

  useEffect(() => {
    getMyPets().then(data => setPets(data as Pet[]))
  }, [])

  const nightCount = startDate && endDate
    ? Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000)
    : 0

  const togglePet = (id: string) => {
    setSelectedPetIds(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    )
  }

  const handleAddPet = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const result = await createPet(formData)
    if (result.error) { setError(result.error); return }
    setShowAddPet(false)
    const updated = await getMyPets()
    setPets(updated as Pet[])
    if (result.petId) setSelectedPetIds(prev => [...prev, result.petId!])
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError('')

    const formData = new FormData()
    formData.set('serviceType', serviceType)
    formData.set('startDate', startDate)
    formData.set('endDate', endDate)
    formData.set('petIds', selectedPetIds.join(','))
    formData.set('specialNeeds', specialNeeds)

    const result = await createBooking(formData)
    setLoading(false)

    if (result.error) {
      setError(result.error)
      return
    }

    router.push(`/booking/${result.bookingId}`)
  }

  return (
    <div className="min-h-screen pt-28 pb-24 px-6">
      <div className="max-w-2xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}>
          <p className="label mb-3">New Booking · 新预约</p>
          <h1 className="font-serif text-4xl font-semibold text-ink mb-2">预约寄养</h1>
          <p className="font-sans text-sm text-ink-faint mb-8">
            Step {step} of 4 · 第 {step} 步（共 4 步）
          </p>

          {/* Progress bar */}
          <div className="flex gap-1 mb-10">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className={`flex-1 h-1 rounded-full ${s <= step ? 'bg-rose' : 'bg-surface-3'}`} />
            ))}
          </div>
        </motion.div>

        {/* Step 1: Service Type */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3">
            <p className="font-serif text-xl font-semibold text-ink mb-4">选择服务类型 · Select Service</p>
            {SERVICE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => { setServiceType(opt.value); setStep(2) }}
                className={`text-left p-5 border rounded-xl transition-colors ${
                  serviceType === opt.value
                    ? 'border-rose bg-rose-faint'
                    : 'border-surface-3 hover:border-rose/30'
                }`}
              >
                <p className="font-serif text-lg font-semibold text-ink">{opt.label}</p>
                <p className="font-sans text-xs text-ink-faint">{opt.labelEn} — {opt.desc}</p>
              </button>
            ))}
          </motion.div>
        )}

        {/* Step 2: Dates */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <p className="font-serif text-xl font-semibold text-ink mb-2">选择日期 · Select Dates</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label mb-2 block">开始日期 · Start</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]} className={inputCls} />
              </div>
              <div>
                <label className="label mb-2 block">结束日期 · End</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                  min={startDate || new Date().toISOString().split('T')[0]} className={inputCls} />
              </div>
            </div>
            {nightCount > 0 && (
              <p className="font-sans text-sm text-ink-muted">共 {nightCount} 晚 · {nightCount} night{nightCount > 1 ? 's' : ''}</p>
            )}
            <div className="flex gap-3 mt-4">
              <button onClick={() => setStep(1)} className="btn-ghost text-sm"><ArrowLeft size={14} /> 上一步</button>
              <button onClick={() => nightCount > 0 && setStep(3)} disabled={nightCount <= 0} className="btn-primary text-sm disabled:opacity-50">
                下一步 <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Select Pets */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <p className="font-serif text-xl font-semibold text-ink mb-2">选择猫咪 · Select Your Cat(s)</p>

            {pets.length === 0 && !showAddPet && (
              <div className="text-center py-8 border border-surface-3 rounded-xl">
                <p className="font-sans text-sm text-ink-muted mb-3">请先添加你的猫咪信息</p>
                <button onClick={() => setShowAddPet(true)} className="btn-ghost text-sm">
                  <Plus size={14} /> 添加猫咪
                </button>
              </div>
            )}

            {pets.map(pet => (
              <button
                key={pet.id}
                onClick={() => togglePet(pet.id)}
                className={`text-left p-4 border rounded-xl flex items-center gap-3 transition-colors ${
                  selectedPetIds.includes(pet.id)
                    ? 'border-rose bg-rose-faint'
                    : 'border-surface-3 hover:border-rose/30'
                }`}
              >
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  selectedPetIds.includes(pet.id) ? 'border-rose bg-rose text-white' : 'border-surface-3'
                }`}>
                  {selectedPetIds.includes(pet.id) && <Check size={12} />}
                </div>
                <div>
                  <p className="font-serif text-base font-semibold text-ink">{pet.name}</p>
                  {pet.breed && <p className="font-sans text-xs text-ink-faint">{pet.breed}</p>}
                </div>
              </button>
            ))}

            {!showAddPet && pets.length > 0 && (
              <button onClick={() => setShowAddPet(true)} className="font-sans text-xs text-rose hover:underline self-start">
                <Plus size={12} className="inline" /> 添加新猫咪
              </button>
            )}

            {showAddPet && (
              <form onSubmit={handleAddPet} className="border border-surface-3 rounded-xl p-5 flex flex-col gap-3">
                <p className="label">快速添加 · Quick Add</p>
                <input name="name" required className={inputCls} placeholder="猫咪名字 · Cat name" />
                <input name="breed" className={inputCls} placeholder="品种 · Breed (optional)" />
                <div className="flex gap-3">
                  <button type="submit" className="btn-primary text-sm">添加</button>
                  <button type="button" onClick={() => setShowAddPet(false)} className="btn-ghost text-sm">取消</button>
                </div>
              </form>
            )}

            <div className="flex gap-3 mt-4">
              <button onClick={() => setStep(2)} className="btn-ghost text-sm"><ArrowLeft size={14} /> 上一步</button>
              <button onClick={() => selectedPetIds.length > 0 && setStep(4)} disabled={selectedPetIds.length === 0}
                className="btn-primary text-sm disabled:opacity-50">
                下一步 <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        )}

        {/* Step 4: Review & Confirm */}
        {step === 4 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <p className="font-serif text-xl font-semibold text-ink mb-2">确认预约 · Review & Confirm</p>

            <div className="border border-surface-3 rounded-xl p-5 flex flex-col gap-3">
              <div className="flex justify-between">
                <span className="label">服务类型</span>
                <span className="font-sans text-sm text-ink">
                  {SERVICE_OPTIONS.find(o => o.value === serviceType)?.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="label">日期</span>
                <span className="font-sans text-sm text-ink">{startDate} → {endDate} ({nightCount} 晚)</span>
              </div>
              <div className="flex justify-between">
                <span className="label">猫咪</span>
                <span className="font-sans text-sm text-ink">
                  {pets.filter(p => selectedPetIds.includes(p.id)).map(p => p.name).join(', ')}
                </span>
              </div>
            </div>

            <div>
              <label className="label mb-2 block">特殊需求 · Special Needs (optional)</label>
              <textarea value={specialNeeds} onChange={e => setSpecialNeeds(e.target.value)}
                rows={3} className={inputCls + ' resize-none'}
                placeholder="用药、饮食、性格注意事项..." />
            </div>

            {error && <p className="font-sans text-xs text-rose">{error}</p>}

            <div className="flex gap-3 mt-4">
              <button onClick={() => setStep(3)} className="btn-ghost text-sm"><ArrowLeft size={14} /> 上一步</button>
              <button onClick={handleSubmit} disabled={loading} className="btn-primary text-sm disabled:opacity-50">
                {loading ? '提交中…' : '提交预约 · Submit'}
                {!loading && <ArrowRight size={14} />}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
