import Map from '../models/Map.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.map');

const getAllMaps = async (req, res) => {
    const maps = await Map.find();
    return success(res, { maps });
};

const getMapById = async (req, res) => {
    const map = await Map.findById(req.params.id);
    if (!map) {
        return fail(res, 'MAP_NOT_FOUND', 'Map not found', 404);
    }
    return success(res, { map });
};

const getDefaultMap = async (req, res) => {
    const map = await Map.findOne();
    if (!map) {
        return fail(res, 'MAP_NOT_FOUND', 'Map not found, please initialize first', 404);
    }
    return success(res, { map });
};

export {
    getAllMaps,
    getMapById,
    getDefaultMap
};
