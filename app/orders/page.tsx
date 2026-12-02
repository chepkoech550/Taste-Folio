import {requireChatGPTUser} from '../chatgpt-auth';
import Orders from '../orders-ui';
export const dynamic='force-dynamic';
export default async function OrdersPage(){await requireChatGPTUser('/orders');return <Orders/>}
