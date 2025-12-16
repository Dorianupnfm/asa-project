<template>
  <div class="min-h-screen bg-gray-50 py-12" v-if="animal">
    <div class="container mx-auto px-4">
      <NuxtLink to="/animales" class="text-blue-600 font-bold mb-8 inline-block">← Volver al catálogo</NuxtLink>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Foto principal -->
        <div class="lg:col-span-2">
          <div class="h-96 bg-gray-300 rounded-lg flex items-center justify-center mb-4">
            <span class="text-gray-500">🖼️ Foto de {{ animal.nombre }}</span>
          </div>
        </div>

        <!-- Info animal -->
        <div>
          <h1 class="text-3xl font-bold mb-4">{{ animal.nombre }}</h1>
          <div class="bg-white p-6 rounded-lg space-y-4 shadow">
            <div><span class="font-bold">🐾 Especie:</span> {{ animal.especie }}</div>
            <div><span class="font-bold">📋 Raza:</span> {{ animal.raza }}</div>
            <div><span class="font-bold">🎂 Edad:</span> {{ animal.edad }} años</div>
            <div><span class="font-bold">👥 Sexo:</span> {{ animal.sexo }}</div>
            <div><span class="font-bold">📏 Tamaño:</span> {{ animal.tamaño }}</div>
            <div><span class="font-bold">💉 Vacunas:</span> {{ animal.vacunas }}</div>
            <button class="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700">
              💚 Solicitar Adopción
            </button>
          </div>
        </div>
      </div>

      <!-- Descripción -->
      <div class="mt-8 bg-white p-6 rounded-lg shadow">
        <h2 class="text-2xl font-bold mb-4">ℹ️ Descripción</h2>
        <p class="text-gray-700 mb-6">{{ animal.descripcion }}</p>
        <h3 class="text-xl font-bold mb-2">😺 Comportamiento</h3>
        <p class="text-gray-700">{{ animal.comportamiento }}</p>
      </div>
    </div>
  </div>
  <div v-else class="min-h-screen flex items-center justify-center">
    <p class="text-gray-500 text-lg">⏳ Cargando...</p>
  </div>
</template>

<script setup>
const route = useRoute();
const animal = ref(null);

onMounted(async () => {
  try {
    const response = await fetch(`http://localhost:5000/api/public/animals/${route.params.id}`);
    animal.value = await response.json();
  } catch (error) {
    console.error('Error:', error);
  }
});
</script>