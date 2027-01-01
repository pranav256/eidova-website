import brand from '../brand.json';

export function Brand() {
  return <img className="brand-wordmark" src={brand.wordmark} alt={brand.name} width={216} height={88} />;
}
