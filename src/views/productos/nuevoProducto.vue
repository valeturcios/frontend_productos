<template>
  <div class="nuevo-producto">
    <Toast />

    <Button label="Registrar" icon="pi pi-plus" @click="abrirModal" />

    <Dialog
      v-model:visible="visible"
      modal
      header="Registrar nuevo producto"
      :style="{ with: '450px' }"
      :draggable="false"
    >
      <div class="formulario-producto">
        <div class="campo">
          <label for="nombre" class="etiqueta">Nombre del producto*:</label>
          <InputText
            v-model="producto.nombre"
            id="nombre"
            class="input-completo"
            placeholder="Ej: Lapto HP"
          />
        </div>

        <div class="campo">
          <label for="descripcion" class="etiqueta">Descripción del producto*:</label>
          <Textarea
            v-model="producto.descripcion"
            id="descripcion"
            class="input-completo"
            placeholder="Ej: Explica el detalle del producto"
            rows="3"
            autoResize
          />
        </div>

        <div class="campo">
          <label for="precio" class="etiqueta">Precio*:</label>
          <InputNumber v-model="producto.precio" id="precio" class="input-completo" />
        </div>
      </div>

      <template #footer>
        <div class="pie-modal">
          <Button
            label="Cancelar"
            icon="pi pi-times"
            class="boton-secundario"
            style="margin-right: 0.5rem"
            severity="secondary"
            @click="cerrarModal"
          />

          <Button
            label="Guardar"
            icon="pi pi-check"
            class="boton-primario"
            @click="guardarProducto"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useToast } from 'primevue/usetoast'
import Toast from 'primevue/toast'
import { useProductoService } from '@/service/api'

// Definir el emit para comunicar al componente padre
const emit = defineEmits(['productoCreado'])

// Inicializar el toast
const toast = useToast()

const visible = ref(false)
const abrirModal = () => {
  visible.value = true
  resetearFormulario()
}
const cerrarModal = () => {
  visible.value = false
}

const producto = reactive({
  nombre: '',
  descripcion: '',
  precio: null,
})

const { createProducto } = useProductoService()

const resetearFormulario = () => {
  //Limpiar el formulario
  producto.nombre = ''
  producto.descripcion = ''
  producto.precio = null
}

const guardarProducto = async () => {
  try {
    // Validación básica
    if (!producto.nombre || !producto.descripcion || !producto.precio) {
      toast.add({
        severity: 'warn',
        summary: 'Campos incompletos',
        detail: 'Por favor completa todos los campos requeridos',
        life: 3000
      })
      return
    }

    // Preparar datos para enviar al API
    const datosProducto = {
      nombre: producto.nombre.trim(),
      descripcion: producto.descripcion.trim(),
      precio: parseFloat(producto.precio),
    }

    //Llamar al endpoint para crear el producto
    const respuesta = await createProducto(datosProducto)

    console.log('Producto creado:', respuesta)

    // Preparar el producto para emitir (adaptarse a la estructura de respuesta)
    let productoCreado = respuesta

    // Si la respuesta tiene una estructura anidada, extraer el producto
    if (respuesta.data) {
      productoCreado = respuesta.data
    } else if (respuesta.producto) {
      productoCreado = respuesta.producto
    }

    // Mostrar alerta de éxito
    toast.add({
      severity: 'success',
      summary: '¡Producto creado!',
      detail: `El producto "${producto.nombre}" ha sido registrado correctamente`,
      life: 4000
    })

    // Emitir evento con el producto creado
    emit('productoCreado', productoCreado)

    // Cerrar Modal
    cerrarModal()
    resetearFormulario()
  } catch (error) {
    console.error('Error al guardar producto:', error)

    // Mostrar alerta de error
    toast.add({
      severity: 'error',
      summary: 'Error al guardar',
      detail: 'No se pudo crear el producto. Intenta nuevamente.',
      life: 4000
    })
  }
}
</script>
