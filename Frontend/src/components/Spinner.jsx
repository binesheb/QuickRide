function Spinner({scale}) {
  return (
    <div>
      <div role="status" aria-label="Loading"
        className={`w-6 h-6 rounded-full border-2 border-zinc-300 border-t-zinc-700 motion-safe:animate-spin scale-${scale}`}
      />
    </div>
  );
}
export default Spinner;
