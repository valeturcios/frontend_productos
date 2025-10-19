<template>
  <div class="dashboard">
    <div class="encabezado">
      <h1>Panel Principal</h1>
      {{ usuario?.name || usuario?.email }}
      <Button label="Salir" @click="cerrarSession" severity="danger" />
    </div>

    <div class="contenido">
      <NuevoProducto @productoCreado="manejarProductoCreado" />
      <ProductoTable ref="tablaRef" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthService } from '@/service/api'
import ProductoTable from './productos/ProductoTable.vue'
import NuevoProducto from './productos/nuevoProducto.vue'

const router = useRouter()
const { getUserData, logout } = useAuthService()
const usuario = ref(null)
const token = ref('')
const tablaRef = ref(null)

onMounted(() => {
  usuario.value = getUserData()
  token.value = localStorage.getItem('auth_token') || ''
})

const cerrarSession = async () => {
  await logout()
  router.push('/login')
}

// Función manejadora para agregar el producto
const manejarProductoCreado = (nuevoProducto) => {
  if (tablaRef.value) {
    tablaRef.value.agregarProducto(nuevoProducto)
  }
}
</script>
