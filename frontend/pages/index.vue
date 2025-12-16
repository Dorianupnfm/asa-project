<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header Hero -->
    <header class="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-20">
      <div class="container mx-auto px-4 text-center">
        <h1 class="text-5xl font-bold mb-4">🐾 ASA - Animales</h1>
        <p class="text-xl mb-8">Dando una segunda oportunidad a los animales</p>
        <NuxtLink to="/animales" class="bg-white text-blue-600 px-8 py-3 rounded-lg font-bold hover:bg-gray-100 inline-block">
          Ver Animales Disponibles
        </NuxtLink>
      </div>
    </header>

    <!-- Animales Destacados -->
    <section class="py-16 bg-white">
      <div class="container mx-auto px-4">
        <h2 class="text-3xl font-bold text-center mb-12">Animales Destacados</h2>
        <div v-if="animals.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div v-for="animal in animals" :key="animal.id" class="bg-gray-100 rounded-lg overflow-hidden hover:shadow-lg">
            <div class="h-64 bg-gray-300 flex items-center justify-center">
              <span class="text-gray-500">🖼️ {{ animal.nombre }}</span>
            </div>
            <div class="p-4">
              <h3 class="text-xl font-bold mb-2">{{ animal.nombre }}</h3>
              <p class="text-gray-600 mb-4">{{ animal.especie }} - {{ animal.edad }} años</p>
              <NuxtLink :to="`/animales/${animal.id}`" class="text-blue-600 font-bold hover:underline">
                Ver Detalles →
              </NuxtLink>
            </div>
          </div>
        </div>
        <div v-else class="text-center text-gray-500">
          ⏳ Cargando animales...
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-800 text-white py-8">
      <div class="container mx-auto px-4 text-center">
        <p>&copy; 2025 ASA - Todos los derechos reservados</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
const animals = ref([]);

onMounted(async () => {
  try {
    const response = await fetch('http://localhost:5000/api/public/animals-featured');
    animals.value = await response.json();
  } catch (error) {
    console.error('Error:', error);
    animals.value = [];
  }
});
</script>