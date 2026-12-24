import { NavLink } from 'react-router';

export default function WorkTabs() {
  return (
    <nav className="segment" aria-label="Вид работы">
      <NavLink to="/work" end>
        Доска
      </NavLink>
      <NavLink to="/work/projects">Проекты</NavLink>
      <NavLink to="/work/time">Время</NavLink>
      <NavLink to="/work/invoices">Счета</NavLink>
    </nav>
  );
}
