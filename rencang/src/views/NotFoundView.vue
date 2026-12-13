
<template>
  <main class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
    <div class="text-center">
      <h1 class="text-7xl font-extrabold text-blue-600">
        404
      </h1>

      <h2 class="mt-4 text-2xl font-bold text-gray-800">
        Halaman Tidak Ditemukan
      </h2>

      <p class="mt-2 text-gray-500">
        Maaf, halaman yang kamu cari tidak tersedia.
      </p>

      <RouterLink
        to="/login"
        class="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
      >
        Kembali ke Beranda
      </RouterLink>
    </div>
  </main>
</template>
