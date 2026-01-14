import { forwardRef } from 'react'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ProductionOrder } from '@/lib/types'

interface RemissionPrintFormatProps {
    order: ProductionOrder
    packagesCount: number
    carrier: string
    trackingNumber: string
    freightCost: number
    getItemDescription: (item: any) => string
}

const RemissionPrintFormat = forwardRef<HTMLDivElement, RemissionPrintFormatProps>(
    ({ order, packagesCount, carrier, trackingNumber, freightCost, getItemDescription }, ref) => {
        return (
            <div ref={ref} className="print-container">
                <style>{`
                    @media print {
                        @page {
                            margin: 20mm;
                            size: letter;
                        }
                        
                        body {
                            print-color-adjust: exact;
                            -webkit-print-color-adjust: exact;
                        }
                        
                        .print-container {
                            font-family: Arial, sans-serif;
                            color: #000;
                        }
                        
                        .page-break {
                            page-break-before: always;
                        }
                        
                        thead {
                            display: table-header-group;
                        }
                        
                        tfoot {
                            display: table-footer-group;
                        }
                        
                        .no-break {
                            page-break-inside: avoid;
                        }
                    }
                    
                    .print-container {
                        width: 100%;
                        max-width: 800px;
                        margin: 0 auto;
                    }
                    
                    .header {
                        border-bottom: 2px solid #000;
                        padding-bottom: 20px;
                        margin-bottom: 20px;
                    }
                    
                    .header-row {
                        display: flex;
                        justify-content: space-between;
                        align-items: start;
                    }
                    
                    .company-info h1 {
                        font-size: 24px;
                        font-weight: bold;
                        margin: 0 0 5px 0;
                    }
                    
                    .company-info p {
                        margin: 2px 0;
                        font-size: 12px;
                    }
                    
                    .document-info {
                        text-align: right;
                    }
                    
                    .document-info h2 {
                        font-size: 18px;
                        font-weight: bold;
                        margin: 0 0 5px 0;
                    }
                    
                    .document-info p {
                        margin: 2px 0;
                        font-size: 12px;
                    }
                    
                    .section {
                        margin-bottom: 20px;
                    }
                    
                    .section-title {
                        font-size: 14px;
                        font-weight: bold;
                        margin-bottom: 10px;
                        text-transform: uppercase;
                    }
                    
                    .info-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 10px;
                        font-size: 12px;
                    }
                    
                    .info-item {
                        margin-bottom: 5px;
                    }
                    
                    .info-label {
                        font-weight: bold;
                        display: inline-block;
                        min-width: 100px;
                    }
                    
                    .items-table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-bottom: 20px;
                        font-size: 12px;
                    }
                    
                    .items-table th {
                        background-color: #f3f4f6;
                        border: 1px solid #000;
                        padding: 8px;
                        text-align: left;
                        font-weight: bold;
                    }
                    
                    .items-table td {
                        border: 1px solid #000;
                        padding: 8px;
                    }
                    
                    .summary {
                        margin-top: 20px;
                        padding: 15px;
                        background-color: #f9fafb;
                        border: 1px solid #000;
                    }
                    
                    .summary-row {
                        display: flex;
                        justify-content: space-between;
                        margin-bottom: 5px;
                        font-size: 12px;
                    }
                    
                    .summary-row.total {
                        font-weight: bold;
                        font-size: 14px;
                        border-top: 2px solid #000;
                        padding-top: 10px;
                        margin-top: 10px;
                    }
                    
                    /* Shipping Labels */
                    .labels-container {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 20px;
                        padding: 20px 0;
                    }
                    
                    .label {
                        border: 2px dashed #000;
                        padding: 20px;
                        min-height: 200px;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                    }
                    
                    .label-header {
                        text-align: center;
                        margin-bottom: 15px;
                    }
                    
                    .label-number {
                        font-size: 24px;
                        font-weight: bold;
                        margin-bottom: 5px;
                    }
                    
                    .label-body {
                        flex: 1;
                    }
                    
                    .label-field {
                        margin-bottom: 10px;
                    }
                    
                    .label-field-name {
                        font-size: 10px;
                        text-transform: uppercase;
                        color: #666;
                    }
                    
                    .label-field-value {
                        font-size: 14px;
                        font-weight: bold;
                        margin-top: 2px;
                    }
                `}</style>

                {/* Main Remission Document */}
                <div className="remission-document">
                    {/* Header */}
                    <div className="header no-break">
                        <div className="header-row">
                            <div className="company-info">
                                <h1>ONEPRO SYSTEM</h1>
                                <p>ERP & POS Solution</p>
                                <p>Tel: (XXX) XXX-XXXX</p>
                            </div>
                            <div className="document-info">
                                <h2>REMISIÓN</h2>
                                <p><strong>No:</strong> {order.order_number || order.id.slice(-8)}</p>
                                <p><strong>Fecha:</strong> {formatDate(new Date().toISOString())}</p>
                            </div>
                        </div>
                    </div>

                    {/* Client Information */}
                    <div className="section no-break">
                        <div className="section-title">Información del Cliente</div>
                        <div className="info-grid">
                            <div className="info-item">
                                <span className="info-label">Nombre:</span>
                                <span>{order.client_name}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Teléfono:</span>
                                <span>{order.client_phone || 'N/A'}</span>
                            </div>
                            <div className="info-item" style={{ gridColumn: 'span 2' }}>
                                <span className="info-label">Dirección:</span>
                                <span>{order.client_address || 'N/A'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Shipping Information */}
                    <div className="section no-break">
                        <div className="section-title">Información de Envío</div>
                        <div className="info-grid">
                            <div className="info-item">
                                <span className="info-label">Transportadora:</span>
                                <span>{carrier || 'N/A'}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">No. Guía:</span>
                                <span>{trackingNumber || 'N/A'}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Paquetes:</span>
                                <span>{packagesCount}</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Costo Envío:</span>
                                <span>{formatCurrency(freightCost)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="section">
                        <div className="section-title">Detalle de Items</div>
                        <table className="items-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '60px' }}>Cant.</th>
                                    <th>Descripción</th>
                                    <th style={{ width: '100px', textAlign: 'right' }}>Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                {order.items.map((item) => (
                                    <tr key={item.id}>
                                        <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                                        <td>{getItemDescription(item)}</td>
                                        <td style={{ textAlign: 'right' }}>{formatCurrency(item.line_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Summary */}
                    <div className="summary no-break">
                        <div className="summary-row">
                            <span>Total Items:</span>
                            <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} unidades</span>
                        </div>
                        <div className="summary-row">
                            <span>Total Paquetes:</span>
                            <span>{packagesCount}</span>
                        </div>
                        <div className="summary-row">
                            <span>Subtotal Productos:</span>
                            <span>{formatCurrency(order.total)}</span>
                        </div>
                        <div className="summary-row">
                            <span>Costo de Envío:</span>
                            <span>{formatCurrency(freightCost)}</span>
                        </div>
                        <div className="summary-row total">
                            <span>TOTAL GENERAL:</span>
                            <span>{formatCurrency(order.total + freightCost)}</span>
                        </div>
                    </div>

                    {/* Notes/Observations */}
                    {order.notes && (
                        <div className="section no-break" style={{ marginTop: '20px' }}>
                            <div className="section-title">Observaciones</div>
                            <p style={{ fontSize: '12px', border: '1px solid #000', padding: '10px' }}>
                                {order.notes}
                            </p>
                        </div>
                    )}
                </div>

                {/* Shipping Labels - New Page */}
                {packagesCount > 0 && (
                    <div className="page-break">
                        <h2 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '20px', fontWeight: 'bold' }}>
                            ETIQUETAS DE ENVÍO
                        </h2>
                        <div className="labels-container">
                            {Array.from({ length: packagesCount }, (_, index) => (
                                <div key={index} className="label">
                                    <div className="label-header">
                                        <div className="label-number">
                                            PAQUETE {index + 1} DE {packagesCount}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#666' }}>
                                            Orden #{order.order_number || order.id.slice(-8)}
                                        </div>
                                    </div>
                                    <div className="label-body">
                                        <div className="label-field">
                                            <div className="label-field-name">Destinatario</div>
                                            <div className="label-field-value">{order.client_name}</div>
                                        </div>
                                        <div className="label-field">
                                            <div className="label-field-name">Dirección</div>
                                            <div className="label-field-value" style={{ fontSize: '12px' }}>
                                                {order.client_address || 'N/A'}
                                            </div>
                                        </div>
                                        <div className="label-field">
                                            <div className="label-field-name">Teléfono</div>
                                            <div className="label-field-value">{order.client_phone || 'N/A'}</div>
                                        </div>
                                        <div className="label-field">
                                            <div className="label-field-name">Transportadora</div>
                                            <div className="label-field-value">{carrier}</div>
                                        </div>
                                        <div className="label-field">
                                            <div className="label-field-name">No. Guía</div>
                                            <div className="label-field-value">{trackingNumber}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )
    }
)

RemissionPrintFormat.displayName = 'RemissionPrintFormat'

export default RemissionPrintFormat
