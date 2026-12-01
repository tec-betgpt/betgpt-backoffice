<template>
  <div class="w-full">
    <div class="p-10 pb-0 max-[450px]:p-2">
      <h2 class="text-2xl font-bold tracking-tight">E-mails</h2>
      <p class="text-muted-foreground">Templates de e-mail das campanhas.</p>
    </div>

    <div class="px-10 pb-16 pt-6 max-[450px]:p-2">
      <MarketingAssetsPage channel="email" embedded />
    </div>
  </div>
</template>

<script setup lang="ts">
import MarketingAssetsPage from "@/components/marketing/MarketingAssetsPage.vue";
</script>
