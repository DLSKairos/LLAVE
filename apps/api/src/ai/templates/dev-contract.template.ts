import { PropertyType } from '@prisma/client';
import { formatCurrency, formatDateLong } from '@llave/shared';
import type { GenerateContractInput } from '../ai.service';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: 'apartamento',
  HOUSE: 'casa',
  ROOM: 'habitación',
  OFFICE: 'oficina',
  WAREHOUSE: 'bodega',
  LOCAL: 'local comercial',
};

/**
 * Contrato de arrendamiento de plantilla estática, usado en modo desarrollo
 * cuando `ANTHROPIC_API_KEY` no está configurada (`AiService.devMode`,
 * sección 9.3 del documento maestro). Es un texto realista, con las
 * cláusulas típicas de un contrato de vivienda urbana bajo la Ley 820 de
 * 2003, con los datos ya interpolados — y marcado sin ambigüedad como
 * generado en modo desarrollo (nunca debe confundirse con un contrato
 * generado por IA real).
 */
export function devContractTemplate(input: GenerateContractInput): string {
  const propertyTypeLabel = PROPERTY_TYPE_LABELS[input.propertyType];
  const canonText = formatCurrency(input.canon);
  const depositText = formatCurrency(input.depositAmount);
  const startDateText = formatDateLong(input.startDate);
  const endDateText = formatDateLong(input.endDate);
  const depositClause = input.depositRequired
    ? `El ARRENDATARIO entrega en este acto al ARRENDADOR, a título de depósito en garantía, la suma de ${depositText}, la cual será restituida al término del contrato, previa verificación del estado del inmueble y del inventario entregado, y descontando las sumas que EL ARRENDATARIO adeude por cualquier concepto derivado del presente contrato.`
    : 'Las partes acuerdan que para este contrato no se exige depósito en garantía.';
  const specialConditionsClause = input.specialConditions?.trim()
    ? input.specialConditions.trim()
    : 'No se pactan condiciones especiales adicionales a las contenidas en este documento.';

  // Bloque 11: cláusula de reajuste por IPC, solo presente cuando el
  // contrato es una renovación con reajuste aplicado (`ContractsService.renew`).
  const ipcClause = input.ipcAdjustment
    ? `

DÉCIMA SEGUNDA. REAJUSTE POR IPC. El presente contrato es una renovación cuyo canon fue reajustado en aplicación del artículo 20 de la Ley 820 de 2003, que autoriza incrementar el canon de arrendamiento de vivienda urbana hasta en el ciento por ciento (100%) del incremento del Índice de Precios al Consumidor (IPC) certificado para el año calendario inmediatamente anterior. El IPC correspondiente al año ${input.ipcAdjustment.year} fue de ${input.ipcAdjustment.percentage.toFixed(2)}%, por lo cual el canon pasó de ${formatCurrency(input.ipcAdjustment.previousCanon)} a ${formatCurrency(input.ipcAdjustment.newCanon)}.`
    : '';

  return `[CONTRATO GENERADO EN MODO DESARROLLO — ANTHROPIC_API_KEY no está configurada. Este texto es una plantilla estática de referencia, NO fue generado por IA]

CONTRATO DE ARRENDAMIENTO DE VIVIENDA URBANA

Entre los suscritos, a saber: ${input.landlordName}, identificado(a) con el correo electrónico ${input.landlordEmail}, quien en adelante se denominará EL ARRENDADOR, y ${input.tenantName}, identificado(a) con el correo electrónico ${input.tenantEmail}, quien en adelante se denominará EL ARRENDATARIO, hemos convenido celebrar el presente contrato de arrendamiento, el cual se regirá por la Ley 820 de 2003, el Código Civil colombiano y las siguientes cláusulas:

PRIMERA. OBJETO E IDENTIFICACIÓN DEL INMUEBLE. EL ARRENDADOR entrega a título de arrendamiento a EL ARRENDATARIO, quien recibe a satisfacción, el inmueble denominado "${input.propertyName}", tipo ${propertyTypeLabel}, ubicado en ${input.propertyAddress}, ${input.propertyCity}, Colombia.

SEGUNDA. DESTINACIÓN. El inmueble objeto de este contrato se destinará exclusivamente para vivienda del ARRENDATARIO y su núcleo familiar, quedando prohibido darle un uso diferente sin autorización previa y escrita del ARRENDADOR.

TERCERA. CANON DE ARRENDAMIENTO. El canon mensual de arrendamiento es de ${canonText}, suma que EL ARRENDATARIO pagará por mensualidades anticipadas dentro de los primeros cinco (5) días calendario de cada mes, en la cuenta o por el medio que EL ARRENDADOR indique.

CUARTA. DURACIÓN. El presente contrato tendrá una duración desde el ${startDateText} hasta el ${endDateText}, prorrogable automáticamente por períodos iguales en los términos del artículo 6 de la Ley 820 de 2003, salvo que alguna de las partes manifieste su voluntad de terminarlo conforme a la ley.

QUINTA. DEPÓSITO. ${depositClause}

SEXTA. SERVICIOS PÚBLICOS. Los servicios públicos domiciliarios del inmueble (acueducto, alcantarillado, energía eléctrica, gas domiciliario y demás que apliquen) estarán a cargo de EL ARRENDATARIO durante la vigencia del contrato, salvo pacto expreso en contrario entre las partes.

SÉPTIMA. OBLIGACIONES DEL ARRENDADOR. EL ARRENDADOR se obliga a: (i) entregar el inmueble en buen estado de servicio, seguridad y sanidad; (ii) mantener el inmueble en las condiciones que sirvieron de base para el contrato, salvo el deterioro natural por el uso legítimo; y (iii) realizar oportunamente las reparaciones necesarias que no sean imputables a EL ARRENDATARIO.

OCTAVA. OBLIGACIONES DEL ARRENDATARIO. EL ARRENDATARIO se obliga a: (i) pagar cumplidamente el canon de arrendamiento en la fecha pactada; (ii) cuidar el inmueble y responder por los daños que le sean imputables; (iii) no subarrendar ni ceder el contrato sin autorización previa y escrita de EL ARRENDADOR; y (iv) restituir el inmueble en las mismas condiciones en que lo recibió, salvo el deterioro natural por el uso legítimo, al momento de la terminación del contrato.

NOVENA. TERMINACIÓN Y RESTITUCIÓN. El contrato podrá terminarse por las causales previstas en los artículos 22 a 24 de la Ley 820 de 2003. Terminado el contrato por cualquier causa, EL ARRENDATARIO se obliga a restituir el inmueble a paz y salvo por todo concepto, dentro de los plazos legales.

DÉCIMA. CONDICIONES ESPECIALES. ${specialConditionsClause}

DÉCIMA PRIMERA. NOTIFICACIONES. Para todos los efectos derivados del presente contrato, las partes señalan como medio de notificación los correos electrónicos indicados en el encabezado de este documento.${ipcClause}

Para constancia, se firma el presente contrato por las partes que en él intervinieron, mediante firma biométrica registrada dentro de la plataforma LLAVE.

EL ARRENDADOR                                    EL ARRENDATARIO
${input.landlordName}                                    ${input.tenantName}`;
}
