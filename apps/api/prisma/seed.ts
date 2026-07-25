import { PrismaClient, Difficulty } from "@prisma/client";
const prisma = new PrismaClient();
const cases = [
  {id:"case001",title:"Tiếng Chuông Lúc 0 Giờ",description:"Một căn phòng khóa kín. Một chiếc đồng hồ ngừng chạy.",difficulty:Difficulty.MEDIUM,estimatedTime:75,tags:["locked-room","timeline"],theme:"Dinh thự ven sông",tone:"noir",twist:"false timestamp"},
  {id:"case002",title:"Chuyến Tàu Cuối",description:"Một hành khách biến mất giữa hai ga.",difficulty:Difficulty.MEDIUM,estimatedTime:75,tags:["train","alibi"],theme:"Tàu đêm",tone:"claustrophobic",twist:"hidden passage"},
  {id:"case003",title:"Phòng 404",description:"Cuộc gọi từ căn phòng không tồn tại.",difficulty:Difficulty.HARD,estimatedTime:90,tags:["technology","architecture"],theme:"Khách sạn",tone:"tech-noir",twist:"erased floor plan"},
  {id:"case004",title:"Bức Tranh Sau Lớp Kính",description:"Một kiệt tác biến mất trong bốn phút mất điện.",difficulty:Difficulty.EASY,estimatedTime:45,tags:["museum","art-theft","observation"],theme:"Bảo tàng mỹ thuật",tone:"cozy mystery",twist:"replayed camera loop"},
  {id:"case005",title:"Bản Nhạc Không Người Chơi",description:"Một buổi độc tấu vang lên trong căn phòng không có người chơi.",difficulty:Difficulty.MEDIUM,estimatedTime:70,tags:["music","mechanism","alibi"],theme:"Nhạc viện cổ",tone:"melancholic noir",twist:"remote piano performance"},
  {id:"case006",title:"Hải Đăng Tắt Lúc Bình Minh",description:"Đèn biển tắt giữa bão và một tàu hàng biến mất.",difficulty:Difficulty.HARD,estimatedTime:100,tags:["maritime","survival","conspiracy"],theme:"Đảo hải đăng cô lập",tone:"maritime noir",twist:"synchronized false signals"},
];
async function main(){for(const item of cases) await prisma.case.upsert({where:{id:item.id},update:item,create:{...item,playerCount:1,author:"CaseVerse Studio",version:"1.0.0"}})}
main().finally(()=>prisma.$disconnect());
