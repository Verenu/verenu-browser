<script>
  let text = $state('');
  export const get = () => text;
  export const set = (t) => { text = t; };
</script>

<textarea bind:value={text}></textarea>
