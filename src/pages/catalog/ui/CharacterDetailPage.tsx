import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CharacterDetail } from "@/widgets/character-detail";

/**
 * Detail view rendered in the catalog's Outlet. Closing it navigates back
 * to the plain list route, keeping the current page/search in the URL.
 */
export function CharacterDetailPage() {
  const { characterId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  if (!characterId) {
    return null;
  }

  const closeDetail = () => {
    const queryString = searchParams.toString();
    navigate(queryString ? `/characters?${queryString}` : "/characters?page=1");
  };

  return <CharacterDetail characterId={characterId} onClose={closeDetail} />;
}
