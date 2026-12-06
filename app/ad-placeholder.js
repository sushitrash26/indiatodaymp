export default function AdPlaceholder({ placement }) {
  return (
    <div className={'ad-placeholder ad-' + placement} data-ad-client="ca-pub-0000000000000000" data-placement={placement}>
      <span>विज्ञापन</span>
    </div>
  );
}
