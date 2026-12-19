<script lang="ts">
  // A field with a letter limit (`maxlength`) cuts a longer paste without a word: this line says so when the limit is reached
  // (T-417, T-430 m3, T-440 finding 1). `id`: for the field's aria-describedby.
  let { value, max, id }: { value: string | undefined; max: number; id?: string } = $props()
</script>

{#if [...(value ?? '')].length >= max}<span class="roster-max" {id} role="status">Tối đa {max} chữ; phần dài hơn không được giữ.</span>{/if}
