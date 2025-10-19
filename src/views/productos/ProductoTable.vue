<template>
  <div class="tabla-productos">
    <Card>
      <template #title>
        <div class="header-tabla">
          <span>Listado de Productos</span>
          <Button
            label="Generar PDF Completo"
            icon="pi pi-file-pdf"
            class="p-button-sm p-button-help"
            @click="generarPDFCompleto"
            :disabled="productos.length === 0"
          />
        </div>
      </template>
      <template #content>
        <div class="contenedor-tabla">
          <DataTable
            :value="productos"
            :loading="cargando"
            paginator
            :rows="filasPorPagina"
            :rowsPerPageOptions="[5, 10, 20, 50]"
            :totalRecords="productos.length"
            tableStyle="min-width: 50rem"
            class="p-datatable-sm"
            @page="onPage"
          >
            <Column field="id" header="ID" style="width: 10%"></Column>
            <Column field="nombre" header="Nombre" style="width: 25%"></Column>
            <Column field="descripcion" header="Descripción" style="width: 25%">
              <template #body="datosFila">
                {{ datosFila.data.descripcion || 'Sin descripción' }}
              </template>
            </Column>
            <Column field="precio" header="Precio" style="width: 15%">
              <template #body="datosFila">
                {{ formatearPrecio(datosFila.data.precio) }}
              </template>
            </Column>
            <Column header="Acciones" style="width: 25%">
              <template #body="datosFila">
                <div class="acciones-tabla">
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-text p-button-warning"
                    v-tooltip.top="'Editar'"
                    @click="editarProducto(datosFila.data)"
                  />
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-text p-button-danger"
                    v-tooltip.top="'Eliminar'"
                    @click="confirmarEliminar(datosFila.data)"
                  />
                   <Button
                    icon="pi pi-file-pdf"
                    class="p-button-rounded p-button-text p-button-info"
                    v-tooltip.top="'Generar PDF'"
                    @click="generarPDF(datosFila.data)"
                  />
                </div>
              </template>
            </Column>

            <template #empty>
              <div class="estado-vacio">
                <i class="pi pi-inbox" style="font-size: 2rem"></i>
                <p>No se encontraron productos en la DB</p>
              </div>
            </template>

            <template #loading>
              <div class="estado-cargando">
                <i class="pi pi-spinner pi-spin" style="font-size: 2rem"></i>
                <p>Cargando productos...</p>
              </div>
            </template>
          </DataTable>
        </div>

        <div class="informacion-tabla">
          <span class="p-text-secondary">
            Mostrando {{ mostrarDesde }} a {{ mostrarHasta }} de {{ productos.length }} productos
          </span>
        </div>
      </template>
    </Card>

    <!-- Dialog de confirmación de eliminación -->
    <Dialog
      v-model:visible="mostrarDialogEliminar"
      :style="{ width: '450px' }"
      header="Confirmar Eliminación"
      :modal="true"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle" style="font-size: 2rem; color: var(--red-500)"></i>
        <span>
          ¿Está seguro de que desea eliminar el producto
          <b>{{ productoSeleccionado?.nombre }}</b>?
        </span>
      </div>
      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="mostrarDialogEliminar = false"
        />
        <Button
          label="Eliminar"
          icon="pi pi-check"
          class="p-button-danger"
          @click="eliminarProducto"
        />
      </template>
    </Dialog>

    <!-- Dialog de edición de producto -->
    <Dialog
      v-model:visible="mostrarDialogEditar"
      :style="{ width: '550px' }"
      header="Editar Producto"
      :modal="true"
    >
      <div class="formulario-editar">
        <div class="field">
          <label for="nombre">Nombre</label>
          <InputText
            id="nombre"
            v-model="productoEditado.nombre"
            class="w-full"
            :class="{ 'p-invalid': errores.nombre }"
          />
          <small v-if="errores.nombre" class="p-error">{{ errores.nombre }}</small>
        </div>
        <div class="field">
          <label for="descripcion">Descripción</label>
          <Textarea
            id="descripcion"
            v-model="productoEditado.descripcion"
            rows="3"
            class="w-full"
          />
        </div>
        <div class="field">
          <label for="precio">Precio</label>
          <InputNumber
            id="precio"
            v-model="productoEditado.precio"
            mode="currency"
            currency="MXN"
            locale="es-MX"
            class="w-full"
            :class="{ 'p-invalid': errores.precio }"
          />
          <small v-if="errores.precio" class="p-error">{{ errores.precio }}</small>
        </div>
      </div>
      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="cerrarDialogEditar"
        />
        <Button
          label="Guardar"
          icon="pi pi-check"
          class="p-button-success"
          @click="actualizarProducto"
          :loading="guardando"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useProductoService } from '@/service/api'
import { useToast } from 'primevue/usetoast'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

const { obtenerProductos, eliminarProducto: eliminarProductoAPI, actualizarProducto: actualizarProductoAPI } = useProductoService()
const toast = useToast()

// Variables reactivas
const productos = ref([])
const cargando = ref(false)
const guardando = ref(false)
const filasPorPagina = ref(5)
const paginaActual = ref(0)
const mostrarDialogEliminar = ref(false)
const mostrarDialogEditar = ref(false)
const productoSeleccionado = ref(null)
const productoEditado = ref({})
const errores = ref({})

// Paginador desde
const mostrarDesde = computed(() => {
  if (productos.value.length === 0) return 0
  return paginaActual.value * filasPorPagina.value + 1
})

// Paginador hasta
const mostrarHasta = computed(() => {
  const hasta = (paginaActual.value + 1) * filasPorPagina.value
  return Math.min(hasta, productos.value.length)
})

// Evento de cambio de página
const onPage = (event) => {
  paginaActual.value = event.page
  filasPorPagina.value = event.rows
}

// Método para convertir el precio
const formatearPrecio = (precio) => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(precio || 0)
}

// Cargar productos
const cargarProductos = async () => {
  cargando.value = true
  try {
    const respuesta = await obtenerProductos()

    // Manejar diferentes formatos de respuesta
    if (Array.isArray(respuesta)) {
      productos.value = respuesta
    } else if (respuesta && Array.isArray(respuesta.data)) {
      productos.value = respuesta.data
    } else if (respuesta && respuesta.productos && Array.isArray(respuesta.productos)) {
      productos.value = respuesta.productos
    } else if (respuesta && respuesta.items && Array.isArray(respuesta.items)) {
      productos.value = respuesta.items
    } else {
      productos.value = []
    }
  } catch (error) {
    console.error('Error al cargar productos:', error)
    productos.value = []

    let errorMessage = 'No se pudieron cargar los productos'

    if (error.response) {
      if (error.response.status === 500) {
        errorMessage = 'Error en el servidor. Por favor contacta al administrador.'
      } else if (error.response.status === 404) {
        errorMessage = 'Endpoint no encontrado. Verifica la configuración del API.'
      } else if (error.response.status === 401) {
        errorMessage = 'No autorizado. Inicia sesión nuevamente.'
      } else {
        errorMessage = error.response.data?.message || errorMessage
      }
    } else if (error.request) {
      errorMessage = 'No se pudo conectar con el servidor. Verifica que esté corriendo.'
    }

    toast.add({
      severity: 'error',
      summary: 'Error al cargar productos',
      detail: errorMessage,
      life: 5000
    })
  } finally {
    cargando.value = false
  }
}

// Método para agregar un nuevo producto a la lista
const agregarProducto = (nuevoProducto) => {
  productos.value.unshift(nuevoProducto)
  paginaActual.value = 0
}

// Confirmar eliminación
const confirmarEliminar = (producto) => {
  productoSeleccionado.value = producto
  mostrarDialogEliminar.value = true
}

// Eliminar producto
const eliminarProducto = async () => {
  try {
    await eliminarProductoAPI(productoSeleccionado.value.id)

    const index = productos.value.findIndex(p => p.id === productoSeleccionado.value.id)
    if (index !== -1) {
      productos.value.splice(index, 1)
    }

    toast.add({
      severity: 'success',
      summary: 'Éxito',
      detail: 'Producto eliminado correctamente',
      life: 3000
    })

    mostrarDialogEliminar.value = false
    productoSeleccionado.value = null
  } catch (error) {
    console.error('Error al eliminar producto:', error)
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'No se pudo eliminar el producto',
      life: 3000
    })
  }
}

// Editar producto
const editarProducto = (producto) => {
  productoEditado.value = { ...producto }
  errores.value = {}
  mostrarDialogEditar.value = true
}

// Validar formulario de edición
const validarFormulario = () => {
  errores.value = {}

  if (!productoEditado.value.nombre || productoEditado.value.nombre.trim() === '') {
    errores.value.nombre = 'El nombre es obligatorio'
  }

  if (!productoEditado.value.precio || productoEditado.value.precio <= 0) {
    errores.value.precio = 'El precio debe ser mayor a 0'
  }

  return Object.keys(errores.value).length === 0
}

// Actualizar producto
const actualizarProducto = async () => {
  if (!validarFormulario()) {
    return
  }

  guardando.value = true
  try {
    await actualizarProductoAPI(productoEditado.value.id, productoEditado.value)

    const index = productos.value.findIndex(p => p.id === productoEditado.value.id)
    if (index !== -1) {
      productos.value[index] = { ...productoEditado.value }
    }

    toast.add({
      severity: 'success',
      summary: 'Éxito',
      detail: 'Producto actualizado correctamente',
      life: 3000
    })

    cerrarDialogEditar()
  } catch (error) {
    console.error('Error al actualizar producto:', error)
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'No se pudo actualizar el producto',
      life: 3000
    })
  } finally {
    guardando.value = false
  }
}

// Cerrar dialog de edición
const cerrarDialogEditar = () => {
  mostrarDialogEditar.value = false
  productoEditado.value = {}
  errores.value = {}
}

// 📄 Generar PDF individual de un producto
const generarPDF = (producto) => {
  const doc = new jsPDF()

  // Título
  doc.setFontSize(20)
  doc.setTextColor(40)
  doc.text('Detalle del Producto', 105, 20, { align: 'center' })

  // Línea decorativa
  doc.setDrawColor(0, 123, 255)
  doc.setLineWidth(0.5)
  doc.line(20, 25, 190, 25)

  // Información del producto
  doc.setFontSize(12)
  doc.setTextColor(60)

  const margenIzquierdo = 20
  let posicionY = 40

  doc.setFont(undefined, 'bold')
  doc.text('ID:', margenIzquierdo, posicionY)
  doc.setFont(undefined, 'normal')
  doc.text(String(producto.id), margenIzquierdo + 30, posicionY)

  posicionY += 15
  doc.setFont(undefined, 'bold')
  doc.text('Nombre:', margenIzquierdo, posicionY)
  doc.setFont(undefined, 'normal')
  doc.text(producto.nombre, margenIzquierdo + 30, posicionY)

  posicionY += 15
  doc.setFont(undefined, 'bold')
  doc.text('Descripción:', margenIzquierdo, posicionY)
  doc.setFont(undefined, 'normal')
  const descripcion = producto.descripcion || 'Sin descripción'
  const lineasDescripcion = doc.splitTextToSize(descripcion, 140)
  doc.text(lineasDescripcion, margenIzquierdo + 30, posicionY)

  posicionY += (lineasDescripcion.length * 7) + 8
  doc.setFont(undefined, 'bold')
  doc.text('Precio:', margenIzquierdo, posicionY)
  doc.setFont(undefined, 'normal')
  doc.text(formatearPrecio(producto.precio), margenIzquierdo + 30, posicionY)

  // Pie de página
  doc.setFontSize(10)
  doc.setTextColor(150)
  doc.text(`Generado el: ${new Date().toLocaleString('es-MX')}`, 105, 280, { align: 'center' })

  // Guardar PDF
  doc.save(`producto_${producto.id}_${producto.nombre}.pdf`)

  toast.add({
    severity: 'info',
    summary: 'PDF Generado',
    detail: 'El PDF se ha descargado correctamente',
    life: 3000
  })
}

// 📋 Generar PDF de todos los productos
const generarPDFCompleto = () => {
  const doc = new jsPDF()

  // Título
  doc.setFontSize(20)
  doc.setTextColor(40)
  doc.text('Listado de Productos', 105, 20, { align: 'center' })

  // Línea decorativa
  doc.setDrawColor(0, 123, 255)
  doc.setLineWidth(0.5)
  doc.line(20, 25, 190, 25)

  // Información de resumen
  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(`Total de productos: ${productos.value.length}`, 20, 35)
  doc.text(`Generado: ${new Date().toLocaleString('es-MX')}`, 20, 40)

  // Preparar productos
  let posY = 50
  const margen = 20
  const anchoLinea = 170

  doc.setFontSize(9)

  productos.value.forEach((producto, index) => {
    // Verificar si necesitamos una nueva página
    if (posY > 270) {
      doc.addPage()
      posY = 20
    }

    // Fondo alternado
    if (index % 2 === 0) {
      doc.setFillColor(245, 245, 245)
      doc.rect(margen, posY - 5, anchoLinea, 20, 'F')
    }

    // Contenido
    doc.setTextColor(40)
    doc.setFont(undefined, 'bold')
    doc.text(`ID: ${producto.id}`, margen + 2, posY)

    doc.setFont(undefined, 'normal')
    doc.text(`${producto.nombre}`, margen + 20, posY)

    const descripcion = producto.descripcion || 'Sin descripción'
    const descripcionCorta = descripcion.length > 50
      ? descripcion.substring(0, 50) + '...'
      : descripcion
    doc.text(descripcionCorta, margen + 2, posY + 5)

    doc.setFont(undefined, 'bold')
    doc.text(formatearPrecio(producto.precio), margen + 150, posY, { align: 'right' })

    posY += 22
  })

  // Total
  posY += 10
  if (posY > 270) {
    doc.addPage()
    posY = 20
  }

  const total = productos.value.reduce((sum, p) => sum + (p.precio || 0), 0)
  doc.setDrawColor(0, 123, 255)
  doc.line(margen, posY - 5, margen + anchoLinea, posY - 5)

  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text('TOTAL:', margen + 120, posY)
  doc.text(formatearPrecio(total), margen + 170, posY, { align: 'right' })

  // Pie de página en todas las páginas
  const totalPages = doc.internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(
      `Página ${i} de ${totalPages}`,
      105,
      doc.internal.pageSize.height - 10,
      { align: 'center' }
    )
  }

  // Guardar PDF
  const fecha = new Date().toISOString().split('T')[0]
  doc.save(`productos_${fecha}.pdf`)

  toast.add({
    severity: 'success',
    summary: 'PDF Generado',
    detail: `Se generó el PDF con ${productos.value.length} productos`,
    life: 3000
  })
}

// Exponer métodos al componente padre
defineExpose({
  cargarProductos,
  agregarProducto
})

// Ciclo de vida de carga del componente
onMounted(() => {
  cargarProductos()
})
</script>

<style scoped>
.tabla-productos {
  padding: 1rem;
}

.header-tabla {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.contenedor-tabla {
  margin-bottom: 1rem;
}

.acciones-tabla {
  display: flex;
  gap: 0.25rem;
  justify-content: center;
}

.estado-vacio,
.estado-cargando {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  gap: 1rem;
  color: var(--text-color-secondary);
}

.informacion-tabla {
  padding: 1rem 0;
  text-align: center;
}

.confirmation-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
}

.formulario-editar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 0;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field label {
  font-weight: 600;
  color: var(--text-color);
}

.w-full {
  width: 100%;
}

.p-invalid {
  border-color: var(--red-500);
}

.p-error {
  color: var(--red-500);
  font-size: 0.875rem;
  margin-top: 0.25rem;
}
</style>
