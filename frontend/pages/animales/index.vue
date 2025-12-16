<template>
  <div class="min-h-screen bg-gray-50 py-12">
    <div class="container mx-auto px-4">
      <h1 class="text-4xl font-bold mb-12">🐾 Nuestros Animales</h1>
      
      <!-- Filtros -->
      <div class="bg-white p-6 rounded-lg mb-8 flex gap-4">
        <input v-model="especie" type="text" placeholder="Especie (gato, perro...)" class="border px-4 py-2 rounded flex-1">
        <button @click="buscar" class="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 font-bold">
          🔍 Buscar
        </button>
      </div>

      <!-- Grid de animales -->
      <div v-if="animals.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div v-for="animal in animals" :key="animal.id" class="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition cursor-pointer" @click="goTo(animal.id)">
          <div class="h-48 bg-gray-300 flex items-center justify-center">
            <span class="text-gray-500">🖼️ {{ animal.nombre }}</span>
          </div>
          <div class="p-4">
            <h3 class="font-bold text-lg mb-2">{{ animal.nombre }}</h3>
            <p class="text-sm text-gray-600 mb-3">{{ animal.especie }} | {{ animal.tamaño }}</p>
            <span class="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-sm">Disponible</span>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-12">
        <p class="text-gray-500 text-lg">⏳ Cargando animales...</p>
      </div>
    </div>
  </div>
</template>

<script setup>
const animals = ref([]);
const especie = ref('');

const buscar = async () => {
  try {
    const query = especie.value ? `?especie=${especie.value}` : '';
    const response = await fetch(`http://localhost:5000/api/public/animals${query}`);
    const data = await response.json();
    animals.value = data.animals || [];
  } catch (error) {
    console.error('Error:', error);
  }
};

const goTo = (id) => {
  navigateTo(`/animales/${id}`);
};

onMounted(buscar);
</script>