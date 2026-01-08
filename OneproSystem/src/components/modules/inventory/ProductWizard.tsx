import { useState } from 'react'
import { X, ChevronRight, ChevronLeft, Check } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { toast } from 'sonner'
import CategorySelector from '@/components/modules/inventory/CategorySelector'
import { supabase } from '@/lib/supabase'

interface ProductWizardProps {
    open: boolean
    onClose: () => void
    onSuccess: () => void
}

interface ProductData {
    name: string
    description: string
    category: string
}

interface AttributeDefinition {
    name: string
    values: string[]
}

interface VariantData {
    sku: string
    attributes: Record<string, string>
    list_price: number
    stock_quantity: number
    barcode?: string
}

const WIZARD_STEPS = ['Información General', 'Atributos', 'Generar Variantes']

export default function ProductWizard({ open, onClose, onSuccess }: ProductWizardProps) {
    const [currentStep, setCurrentStep] = useState(0)
    const [loading, setLoading] = useState(false)

    // Step 1: Product Info
    const [productData, setProductData] = useState<ProductData>({
        name: '',
        description: '',
        category: '',
    })

    // Step 2: Attributes
    const [attributes, setAttributes] = useState<AttributeDefinition[]>([])
    const [newAttrName, setNewAttrName] = useState('')
    const [newAttrValue, setNewAttrValue] = useState('')

    // Step 3: Variants
    const [variants, setVariants] = useState<VariantData[]>([])

    const handleNext = () => {
        if (currentStep === 0) {
            // Validate Step 1
            if (!productData.name.trim()) {
                toast.error('El nombre del producto es obligatorio')
                return
            }
        }

        if (currentStep === 1) {
            // Generate variants from attributes
            generateVariants()
        }

        setCurrentStep((prev) => Math.min(prev + 1, WIZARD_STEPS.length - 1))
    }

    const handleBack = () => {
        setCurrentStep((prev) => Math.max(prev - 1, 0))
    }

    const addAttribute = () => {
        if (!newAttrName) return

        const existing = attributes.find((a) => a.name === newAttrName)
        if (existing) {
            toast.error('Este atributo ya existe')
            return
        }

        setAttributes([...attributes, { name: newAttrName, values: [] }])
        setNewAttrName('')
    }

    const addAttributeValue = (attrName: string) => {
        if (!newAttrValue) return

        setAttributes(
            attributes.map((attr) =>
                attr.name === attrName
                    ? { ...attr, values: [...attr.values, newAttrValue] }
                    : attr
            )
        )
        setNewAttrValue('')
    }

    const removeAttribute = (attrName: string) => {
        setAttributes(attributes.filter((a) => a.name !== attrName))
    }

    const removeAttributeValue = (attrName: string, value: string) => {
        setAttributes(
            attributes.map((attr) =>
                attr.name === attrName
                    ? { ...attr, values: attr.values.filter((v) => v !== value) }
                    : attr
            )
        )
    }

    const generateVariants = () => {
        if (attributes.length === 0) {
            setVariants([
                {
                    sku: '',
                    attributes: {},
                    list_price: 0,
                    stock_quantity: 0,
                },
            ])
            return
        }

        // Generate all combinations
        const combinations: Record<string, string>[] = []

        const generateCombinations = (index: number, current: Record<string, string>) => {
            if (index === attributes.length) {
                combinations.push({ ...current })
                return
            }

            const attr = attributes[index]
            for (const value of attr.values) {
                generateCombinations(index + 1, { ...current, [attr.name]: value })
            }
        }

        generateCombinations(0, {})

        const newVariants: VariantData[] = combinations.map((combo, idx) => ({
            sku: `${productData.name.substring(0, 3).toUpperCase()}-${idx + 1}`,
            attributes: combo,
            list_price: 0,
            stock_quantity: 0,
        }))

        setVariants(newVariants)
    }

    const updateVariant = (index: number, field: keyof VariantData, value: any) => {
        setVariants(
            variants.map((v, i) => (i === index ? { ...v, [field]: value } : v))
        )
    }

    const handleFinish = async () => {
        setLoading(true)

        try {
            // 1. Create product
            const { data: product, error: productError } = await supabase
                .from('products')
                .insert({
                    name: productData.name,
                    description: productData.description,
                    category: productData.category,
                })
                .select()
                .single()

            if (productError) throw productError

            // 2. Create variants
            const variantsToInsert = variants.map((v) => ({
                product_id: product.id,
                sku: v.sku,
                barcode: v.barcode || null,
                attributes: v.attributes,
                stock_quantity: v.stock_quantity,
                list_price: v.list_price,
                cost_price: 0,
            }))

            const { error: variantsError } = await supabase
                .from('product_variants')
                .insert(variantsToInsert)

            if (variantsError) throw variantsError

            // Success
            onSuccess()
            resetWizard()
            onClose()
        } catch (error) {
            console.error('Error creating product:', error)
            toast.error('Error al crear el producto')
        } finally {
            setLoading(false)
        }
    }

    const resetWizard = () => {
        setCurrentStep(0)
        setProductData({ name: '', description: '', category: '' })
        setAttributes([])
        setVariants([])
        setNewAttrName('')
        setNewAttrValue('')
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle>Crear Producto - {WIZARD_STEPS[currentStep]}</DialogTitle>
                </DialogHeader>

                {/* Progress Indicator */}
                <div className="flex items-center gap-2 mb-4">
                    {WIZARD_STEPS.map((step, index) => (
                        <div key={step} className="flex items-center flex-1">
                            <div
                                className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${index <= currentStep
                                    ? 'bg-primary text-white'
                                    : 'bg-slate-200 text-slate-600'
                                    }`}
                            >
                                {index < currentStep ? <Check className="w-4 h-4" /> : index + 1}
                            </div>
                            {index < WIZARD_STEPS.length - 1 && (
                                <div
                                    className={`flex-1 h-1 mx-2 rounded ${index < currentStep ? 'bg-primary' : 'bg-slate-200'
                                        }`}
                                />
                            )}
                        </div>
                    ))}
                </div>

                {/* Step Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {currentStep === 0 && <Step1ProductInfo data={productData} setData={setProductData} />}
                    {currentStep === 1 && (
                        <Step2Attributes
                            attributes={attributes}
                            newAttrName={newAttrName}
                            setNewAttrName={setNewAttrName}
                            newAttrValue={newAttrValue}
                            setNewAttrValue={setNewAttrValue}
                            onAddAttribute={addAttribute}
                            onAddValue={addAttributeValue}
                            onRemoveAttribute={removeAttribute}
                            onRemoveValue={removeAttributeValue}
                        />
                    )}
                    {currentStep === 2 && (
                        <Step3GenerateVariants variants={variants} onUpdateVariant={updateVariant} />
                    )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-4 border-t">
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancelar
                    </Button>
                    <div className="flex gap-2">
                        {currentStep > 0 && (
                            <Button variant="outline" onClick={handleBack} disabled={loading}>
                                <ChevronLeft className="w-4 h-4 mr-2" />
                                Atrás
                            </Button>
                        )}
                        {currentStep < WIZARD_STEPS.length - 1 ? (
                            <Button onClick={handleNext}>
                                Siguiente
                                <ChevronRight className="w-4 h-4 ml-2" />
                            </Button>
                        ) : (
                            <Button onClick={handleFinish} disabled={loading}>
                                {loading ? 'Creando...' : 'Finalizar'}
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

// Step 1: Product Information
function Step1ProductInfo({
    data,
    setData,
}: {
    data: ProductData
    setData: (data: ProductData) => void
}) {
    return (
        <div className="space-y-4">
            <div className="relative">
                <label className="text-sm font-medium text-slate-700">
                    Nombre del Producto *
                </label>
                <Input
                    value={data.name}
                    onChange={(e) => setData({ ...data, name: e.target.value })}
                    placeholder="Ej: Camiseta Básica"
                    className="relative z-10"
                />
            </div>

            <div>
                <label className="text-sm font-medium text-slate-700">Descripción</label>
                <textarea
                    value={data.description}
                    onChange={(e) => setData({ ...data, description: e.target.value })}
                    placeholder="Descripción del producto..."
                    className="flex min-h-[80px] w-full rounded-[0.75rem] border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
            </div>

            <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                    Categoría
                </label>
                <CategorySelector
                    value={data.category}
                    onChange={(value) => setData({ ...data, category: value })}
                />
            </div>
        </div>
    )
}

// Step 2: Attributes
function Step2Attributes({
    attributes,
    newAttrName,
    setNewAttrName,
    newAttrValue,
    setNewAttrValue,
    onAddAttribute,
    onAddValue,
    onRemoveAttribute,
    onRemoveValue,
}: {
    attributes: AttributeDefinition[]
    newAttrName: string
    setNewAttrName: (value: string) => void
    newAttrValue: string
    setNewAttrValue: (value: string) => void
    onAddAttribute: () => void
    onAddValue: (attrName: string) => void
    onRemoveAttribute: (attrName: string) => void
    onRemoveValue: (attrName: string, value: string) => void
}) {
    const [selectedAttr, setSelectedAttr] = useState<string | null>(null)

    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-600">
                Define los atributos del producto (Talla, Color, Material, etc.)
            </p>

            {/* Add New Attribute */}
            <div className="flex gap-2">
                <Input
                    placeholder="Nombre del atributo (ej: Talla)"
                    value={newAttrName}
                    onChange={(e) => setNewAttrName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && onAddAttribute()}
                />
                <Button onClick={onAddAttribute}>Agregar</Button>
            </div>

            {/* Attributes List */}
            <div className="space-y-3">
                {attributes.map((attr) => (
                    <div key={attr.name} className="p-3 border border-border rounded-[0.75rem]">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-sm">{attr.name}</h4>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => onRemoveAttribute(attr.name)}
                            >
                                <X className="w-4 h-4 text-destructive" />
                            </Button>
                        </div>

                        {/* Values */}
                        <div className="flex flex-wrap gap-1 mb-2">
                            {attr.values.map((value) => (
                                <Badge key={value} variant="secondary" className="gap-1">
                                    {value}
                                    <X
                                        className="w-3 h-3 cursor-pointer"
                                        onClick={() => onRemoveValue(attr.name, value)}
                                    />
                                </Badge>
                            ))}
                        </div>

                        {/* Add Value */}
                        <div className="flex gap-2">
                            <Input
                                placeholder="Agregar valor"
                                value={selectedAttr === attr.name ? newAttrValue : ''}
                                onFocus={() => setSelectedAttr(attr.name)}
                                onChange={(e) => setNewAttrValue(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                        onAddValue(attr.name)
                                    }
                                }}
                                className="h-8 text-sm"
                            />
                            <Button size="sm" onClick={() => onAddValue(attr.name)}>
                                +
                            </Button>
                        </div>
                    </div>
                ))}
            </div>

            {attributes.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">
                    No hay atributos definidos. Agrega al menos uno para generar variantes.
                </p>
            )}
        </div>
    )
}

// Step 3: Generate Variants
function Step3GenerateVariants({
    variants,
    onUpdateVariant,
}: {
    variants: VariantData[]
    onUpdateVariant: (index: number, field: keyof VariantData, value: any) => void
}) {
    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-600">
                {variants.length} variantes generadas. Configura el precio y stock inicial.
            </p>

            <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
                {variants.map((variant, index) => (
                    <div key={index} className="p-3 border border-border rounded-[0.75rem]">
                        <div className="flex flex-wrap gap-1 mb-3">
                            {Object.entries(variant.attributes).map(([key, value]) => (
                                <Badge key={key} variant="outline">
                                    {key}: {value}
                                </Badge>
                            ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-slate-600">SKU</label>
                                <Input
                                    value={variant.sku}
                                    onChange={(e) => onUpdateVariant(index, 'sku', e.target.value)}
                                    className="h-9"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-slate-600">Código de Barras</label>
                                <Input
                                    value={variant.barcode || ''}
                                    onChange={(e) => onUpdateVariant(index, 'barcode', e.target.value)}
                                    placeholder="Opcional"
                                    className="h-9"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-slate-600">Precio de Lista *</label>
                                <Input
                                    type="number"
                                    step="100"
                                    min="0"
                                    value={variant.list_price}
                                    onChange={(e) =>
                                        onUpdateVariant(index, 'list_price', parseFloat(e.target.value) || 0)
                                    }
                                    onFocus={(e) => e.target.select()}
                                    className="h-9"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-slate-600">Stock Inicial</label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={variant.stock_quantity}
                                    onChange={(e) =>
                                        onUpdateVariant(index, 'stock_quantity', parseInt(e.target.value) || 0)
                                    }
                                    onFocus={(e) => e.target.select()}
                                    className="h-9"
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
