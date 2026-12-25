'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { getMyPets, createPet, deletePet } from '@/lib/actions/pet'

const inputCls =
  'w-full px-4 py-3 bg-surface-2 border border-surface-3 rounded-xl font-sans text-sm text-ink ' +
  'focus:outline-none focus:border-rose/50 focus:bg-white transition-all duration-200 placeholder:text-ink-faint'

interface Pet {
  id: string
  name: string
  breed: string | null
  gender: string | null
  weightKg: unknown
  medicalNotes: string | null
  temperament: string | null
}

export default function PetsPage() {
  const [pets, setPets] = useState<Pet[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyPets().then(data => {
      setPets(data as Pet[])
      setLoading(false)
    })
  }, [])

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const formData = new FormData(e.currentTarget)
    const result = await createPet(formData)
    if (result.error) {
      setError(result.error)
      return
    }
    setShowForm(false)
    const updated = await getMyPets()
    setPets(updated as Pet[])
  }

  const handleDelete = async (petId: string) => {
    if (!confirm('确定要删除这只猫咪吗？')) return
    await deletePet(petId)
    const updated = await getMyPets()
    setPets(updated as Pet[])
  }

  if (loading) {
    return <p className="font-sans text-sm text-ink-faint animate-pulse py-8 text-center">Loading...</p>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-serif text-xl font-semibold text-ink">我的猫咪 · My Cats</h2>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
          <Plus size={14} /> 添加猫咪
        </button>
      </div>

      {showForm && (
        <motion.form
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleCreate}
          className="border border-surface-3 rounded-2xl p-6 mb-6 flex flex-col gap-4"
        >
          <p className="label">添加新猫咪 · Add a new cat</p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label mb-2 block">名字 · Name *</label>
              <input name="name" required className={inputCls} placeholder="Cat's name" />
            </div>
            <div>
              <label className="label mb-2 block">品种 · Breed</label>
              <input name="breed" className={inputCls} placeholder="e.g. Orange Tabby" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label mb-2 block">性别 · Gender</label>
              <select name="gender" className={inputCls}>
                <option value="">—</option>
                <option value="Male">Male · 公</option>
                <option value="Female">Female · 母</option>
              </select>
            </div>
            <div>
              <label className="label mb-2 block">体重 (kg)</label>
              <input name="weightKg" type="number" step="0.1" className={inputCls} placeholder="e.g. 4.5" />
            </div>
            <div>
              <label className="label mb-2 block">是否绝育</label>
              <select name="isNeutered" className={inputCls}>
                <option value="">不确定</option>
                <option value="true">是 · Yes</option>
                <option value="false">否 · No</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label mb-2 block">健康/用药情况 · Medical Notes</label>
            <textarea name="medicalNotes" rows={2} className={inputCls + ' resize-none'} placeholder="任何健康或用药需求..." />
          </div>
          <div>
            <label className="label mb-2 block">性格描述 · Temperament</label>
            <input name="temperament" className={inputCls} placeholder="e.g. 胆小、亲人、独立..." />
          </div>

          {error && <p className="text-xs text-rose">{error}</p>}

          <div className="flex gap-3">
            <button type="submit" className="btn-primary text-sm">保存 · Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost text-sm">取消</button>
          </div>
        </motion.form>
      )}

      {pets.length === 0 && !showForm ? (
        <div className="text-center py-16 border border-surface-3 rounded-2xl">
          <p className="text-4xl mb-4">🐱</p>
          <p className="font-sans text-sm text-ink-muted mb-2">还没有添加猫咪</p>
          <p className="font-sans text-xs text-ink-faint">Add your cat to start booking</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pets.map(pet => (
            <div key={pet.id} className="p-5 border border-surface-3 rounded-xl">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-serif text-lg font-semibold text-ink">{pet.name}</h3>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleDelete(pet.id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-ink-faint hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 font-sans text-xs text-ink-muted">
                {pet.breed && <span className="bg-surface-2 px-2 py-0.5 rounded">{pet.breed}</span>}
                {pet.gender && <span className="bg-surface-2 px-2 py-0.5 rounded">{pet.gender}</span>}
                {pet.weightKg != null && <span className="bg-surface-2 px-2 py-0.5 rounded">{String(pet.weightKg)} kg</span>}
                {pet.temperament && <span className="bg-surface-2 px-2 py-0.5 rounded">{pet.temperament}</span>}
              </div>
              {pet.medicalNotes && (
                <p className="font-sans text-xs text-ink-faint mt-2 italic">{pet.medicalNotes}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
