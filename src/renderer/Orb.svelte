<script lang="ts">
  // A soft glass sphere drawn in layers: a wide halo, the body with a light band and a dark core, a chromatic rim.
  // Decoration only; the palette comes from the module id (theme.css, .orb-<id>).
  let { name }: { name: string } = $props()
</script>

<span class="orb orb-{name}" aria-hidden="true">
  <span class="orb-halo"></span>
  <span class="orb-body"><span class="orb-band"></span><span class="orb-core"></span><span class="orb-light"></span></span>
  <span class="orb-rim"></span>
</span>
